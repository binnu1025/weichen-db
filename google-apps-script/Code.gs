/**
 * ============================================================================
 * 緯宸資料庫 - Google Apps Script 後端 API (Code.gs)
 * ============================================================================
 * 功能：
 * 1. 一鍵初始化 Google Sheet 欄位與 Google Drive 檔案上傳資料夾 (setupDatabase)
 * 2. 雙軌驗證：
 *    - 管理員：Google 一鍵登入 (ID Token 驗證本人 Gmail) → 簽發長期憑證
 *    - 訪客/夥伴：瀏覽密碼驗證 → 簽發唯讀憑證
 * 3. 資料表 CRUD（支援前端直接新增 / 編輯 / 刪除，也相容直接編輯 Google Sheet）
 * 4. Google Drive 檔案上傳與 Base64 代理讀取（突破瀏覽器 CORS，支援離線快取與 LINE 分享）
 * 5. 單篇免密碼公開分享 API（憑隨機 shareToken 僅回傳單篇內容與所屬檔案）
 * ============================================================================
 */

const SHEET_NAME = '資料表';
const UPLOAD_FOLDER_NAME = '緯宸依潔資料庫';
const MAX_PROXY_BYTES = 25 * 1024 * 1024; // 單檔上傳與代理上限 25MB

const HEADERS = [
  'id',           // A: 系統唯一編號
  'title',        // B: 標題
  'product',      // C: 產品名稱（例：DOUBLE X、益生菌、空氣清淨機）
  'category',     // D: 分類（例：營養保健、美容保養、居家科技）
  'contentType',  // E: 內容性質（見證案例、故事分享、產品資料、圖片DM、影片連結、常用表單）
  'tags',         // F: 標籤（逗號分隔）
  'summary',      // G: 故事 / 介紹文案 / 重點筆記
  'images',       // H: 圖片連結（多張請用換行分隔，支援 Google Drive 連結或一般網址）
  'pdfUrl',       // I: PDF 連結（Google Drive 連結或一般網址）
  'videoUrl',     // J: 影片連結（YouTube / Google Drive / 其他）
  'externalUrl',  // K: 其他參考連結
  'featured',     // L: 精選置頂 (TRUE / FALSE)
  'allowShare',   // M: 允許單篇公開分享 (TRUE / FALSE)
  'shareToken',   // N: 單篇分享安全碼（系統自動產生）
  'updatedAt',    // O: 最後更新時間 (ISO)
  'audioUrl'      // P: 錄音連結（多支請換行分隔）
];

/**
 * 【第一次安裝必跑一次】
 * 請在 Apps Script 編輯器上方選擇「setupDatabase」並按下「執行」。
 * 會自動建立資料表欄位、雲端硬碟上傳資料夾、以及預設設定值。
 */
function setupDatabase() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }

  // 建立表頭
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    const headerRange = sheet.getRange(1, 1, 1, HEADERS.length);
    headerRange.setFontWeight('bold');
    headerRange.setBackground('#0f2942');
    headerRange.setFontColor('#ffffff');
    sheet.setFrozenRows(1);

    // 設定較好閱讀的欄寬
    const widths = [160, 220, 140, 110, 110, 180, 320, 260, 220, 220, 180, 90, 100, 140, 180];
    widths.forEach(function (w, idx) {
      sheet.setColumnWidth(idx + 1, w);
    });

    // 寫入一筆歡迎範例資料
    const now = new Date().toISOString();
    sheet.appendRow([
      generateId_(),
      '歡迎使用緯宸資料庫（範例資料）',
      'DOUBLE X 綜合營養片',
      '營養保健',
      '產品資料',
      '基礎營養, 蔬果菁華, 範例',
      '這是自動建立的範例資料！\n你可以直接在這個 Google Sheet 修改，或用管理員 Gmail 登入網站後進行新增、編輯與上傳圖片/PDF。',
      '',
      '',
      '',
      '',
      true,
      true,
      generateToken_(12),
      now
    ]);
  }

  // 初始化指令碼屬性 (Script Properties)
  const props = PropertiesService.getScriptProperties();

  if (!props.getProperty('TOKEN_SECRET')) {
    props.setProperty('TOKEN_SECRET', Utilities.getUuid() + '-' + generateToken_(24));
  }

  if (!props.getProperty('VIEW_PASSWORD')) {
    props.setProperty('VIEW_PASSWORD', 'amway888');
  }

  if (!props.getProperty('ADMIN_EMAILS')) {
    const ownerEmail = (Session.getActiveUser().getEmail() || Session.getEffectiveUser().getEmail() || '').trim().toLowerCase();
    props.setProperty('ADMIN_EMAILS', ownerEmail);
  }

  if (!props.getProperty('DRIVE_FOLDER_ID')) {
    const folders = DriveApp.getFoldersByName(UPLOAD_FOLDER_NAME);
    const folder = folders.hasNext() ? folders.next() : DriveApp.createFolder(UPLOAD_FOLDER_NAME);
    props.setProperty('DRIVE_FOLDER_ID', folder.getId());
  }

  Logger.log('✅ 緯宸資料庫初始化完成！');
  Logger.log('管理員 Gmail (ADMIN_EMAILS): ' + props.getProperty('ADMIN_EMAILS'));
  Logger.log('預設瀏覽密碼 (VIEW_PASSWORD): ' + props.getProperty('VIEW_PASSWORD'));
  Logger.log('上傳資料夾 ID (DRIVE_FOLDER_ID): ' + props.getProperty('DRIVE_FOLDER_ID'));
  Logger.log('提示：可至左側「專案設定 → 指令碼屬性」隨時修改密碼、管理員信箱或填入 GOOGLE_CLIENT_ID。');
}

/**
 * GET 測試入口（在瀏覽器直接開部署網址可確認服務是否正常）
 */
function doGet(e) {
  return jsonResponse_({
    ok: true,
    service: '緯宸資料庫 API',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
}

/**
 * POST 主要 API 入口
 * 前端使用 Content-Type: text/plain;charset=utf-8 傳送 JSON 字串以避免 CORS 預檢問題
 */
function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse_({ ok: false, error: '無效的請求內容' });
    }
    const req = JSON.parse(e.postData.contents);
    const action = req.action;

    switch (action) {
      case 'authGoogle':
        return handleAuthGoogle_(req);
      case 'authPassword':
        return handleAuthPassword_(req);
      case 'verifySession':
        return handleVerifySession_(req);
      case 'listItems':
        return handleListItems_(req);
      case 'saveItem':
        return handleSaveItem_(req);
      case 'deleteItem':
        return handleDeleteItem_(req);
      case 'uploadFile':
        return handleUploadFile_(req);
      case 'initResumableUpload':
        return handleInitResumableUpload_(req);
      case 'finalizeUploadedFile':
        return handleFinalizeUploadedFile_(req);
      case 'ensureItemFolder':
        return handleEnsureItemFolder_(req);
      case 'getFile':
        return handleGetFile_(req);
      case 'getFileMeta':
        return handleGetFileMeta_(req);
      case 'getFileChunk':
        return handleGetFileChunk_(req);
      case 'getPublicItem':
        return handleGetPublicItem_(req);
      case 'getPublicFile':
        return handleGetPublicFile_(req);
      case 'getPublicFileMeta':
        return handleGetPublicFileMeta_(req);
      case 'getPublicFileChunk':
        return handleGetPublicFileChunk_(req);
      case 'getWhitelist':
        return handleGetWhitelist_(req);
      case 'addWhitelistEmail':
        return handleAddWhitelistEmail_(req);
      case 'removeWhitelistEmail':
        return handleRemoveWhitelistEmail_(req);
      case 'updateViewPassword':
        return handleUpdateViewPassword_(req);
      case 'organizeExistingFiles':
        return handleOrganizeExistingFiles_(req);
      case 'deleteCategory':
        return handleDeleteCategory_(req);
      default:
        return jsonResponse_({ ok: false, error: '未知的操作: ' + action });
    }
  } catch (err) {
    return jsonResponse_({
      ok: false,
      error: err && err.message ? err.message : String(err)
    });
  }
}

/* ============================================================================
 * 驗證與 Session 處理
 * ============================================================================ */

function handleAuthGoogle_(req) {
  const idToken = (req.idToken || '').trim();
  if (!idToken) {
    return jsonResponse_({ ok: false, error: '缺少 Google 登入憑證' });
  }

  const verifyRes = UrlFetchApp.fetch(
    'https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(idToken),
    { muteHttpExceptions: true }
  );

  if (verifyRes.getResponseCode() !== 200) {
    return jsonResponse_({ ok: false, error: 'Google 登入驗證失敗或憑證已過期，請重試' });
  }

  const info = JSON.parse(verifyRes.getContentText());
  const props = PropertiesService.getScriptProperties();

  // 若後端有設定 GOOGLE_CLIENT_ID，額外驗證 aud 一致性
  const expectedClientId = (props.getProperty('GOOGLE_CLIENT_ID') || '').trim();
  if (expectedClientId && info.aud !== expectedClientId) {
    return jsonResponse_({ ok: false, error: 'Google 用戶端 ID 不符' });
  }

  if (String(info.email_verified) !== 'true') {
    return jsonResponse_({ ok: false, error: '此 Google 帳號信箱尚未驗證' });
  }

  const email = (info.email || '').trim().toLowerCase();
  const ownerEmail = getOwnerEmail_(props);
  const adminList = parseEmailList_(props.getProperty('ADMIN_EMAILS'));
  const viewerList = parseEmailList_(props.getProperty('VIEWER_EMAILS'));

  const isOwner = Boolean(ownerEmail && email === ownerEmail);
  const isAdmin = isOwner || adminList.indexOf(email) !== -1;
  const isViewer = viewerList.indexOf(email) !== -1;

  if (!isAdmin && !isViewer) {
    return jsonResponse_({
      ok: false,
      error: '帳號 ' + email + ' 尚未加入白名單，請聯絡擁有者新增或改用訪客瀏覽密碼登入'
    });
  }

  const role = isAdmin ? 'admin' : 'guest';
  // 簽發 365 天長期有效憑證
  const exp = Date.now() + 365 * 24 * 60 * 60 * 1000;
  const sessionToken = signToken_({
    role: role,
    isOwner: isOwner,
    email: email,
    name: info.name || email,
    picture: info.picture || '',
    exp: exp
  });

  return jsonResponse_({
    ok: true,
    token: sessionToken,
    role: role,
    isOwner: isOwner,
    email: email,
    name: info.name || email,
    picture: info.picture || '',
    exp: exp
  });
}

function handleAuthPassword_(req) {
  const password = String(req.password || '').trim();
  const props = PropertiesService.getScriptProperties();
  const viewPassword = (props.getProperty('VIEW_PASSWORD') || '').trim();

  if (!viewPassword) {
    return jsonResponse_({ ok: false, error: '系統尚未設定瀏覽密碼，請先執行 setupDatabase' });
  }

  if (password !== viewPassword) {
    return jsonResponse_({ ok: false, error: '瀏覽密碼錯誤，請再確認一次' });
  }

  // 簽發 90 天有效訪客 Token
  const exp = Date.now() + 90 * 24 * 60 * 60 * 1000;
  const sessionToken = signToken_({
    role: 'guest',
    email: '',
    name: '夥伴訪客',
    exp: exp
  });

  return jsonResponse_({
    ok: true,
    token: sessionToken,
    role: 'guest',
    name: '夥伴訪客',
    exp: exp
  });
}

function handleVerifySession_(req) {
  const session = requireAuth_(req.token, false);
  if (!session) {
    return jsonResponse_({ ok: false, error: '登入已過期或權限已移除，請重新登入' });
  }
  return jsonResponse_({
    ok: true,
    role: session.role,
    isOwner: Boolean(session.isOwner),
    email: session.email || '',
    name: session.name || '',
    picture: session.picture || '',
    exp: session.exp
  });
}

/* ============================================================================
 * 擁有者專用：Gmail 白名單與瀏覽密碼管理
 * ============================================================================ */

function getOwnerEmail_(props) {
  let owner = (props.getProperty('OWNER_EMAIL') || '').trim().toLowerCase();
  if (!owner) {
    owner = (Session.getEffectiveUser().getEmail() || '').trim().toLowerCase();
    if (!owner) {
      const admins = parseEmailList_(props.getProperty('ADMIN_EMAILS'));
      owner = admins[0] || '';
    }
    if (owner) props.setProperty('OWNER_EMAIL', owner);
  }
  return owner;
}

function parseEmailList_(str) {
  return String(str || '')
    .split(/[,;\s]+/)
    .map(function (s) { return s.trim().toLowerCase(); })
    .filter(Boolean);
}

function requireOwner_(token) {
  const session = verifyToken_(token);
  if (!session || !session.email) return null;
  const props = PropertiesService.getScriptProperties();
  const ownerEmail = getOwnerEmail_(props);
  if (!ownerEmail || session.email.toLowerCase() !== ownerEmail) return null;
  return session;
}

function handleGetWhitelist_(req) {
  if (!requireOwner_(req.token)) {
    return jsonResponse_({ ok: false, error: '僅限資料庫擁有者可管理白名單', code: 'FORBIDDEN' });
  }
  const props = PropertiesService.getScriptProperties();
  const ownerEmail = getOwnerEmail_(props);
  const admins = parseEmailList_(props.getProperty('ADMIN_EMAILS'));
  const viewers = parseEmailList_(props.getProperty('VIEWER_EMAILS'));
  const viewPassword = (props.getProperty('VIEW_PASSWORD') || '').trim();

  // 確保擁有者一定在清單首位
  if (ownerEmail && admins.indexOf(ownerEmail) === -1) {
    admins.unshift(ownerEmail);
  }

  return jsonResponse_({
    ok: true,
    ownerEmail: ownerEmail,
    admins: admins,
    viewers: viewers,
    viewPassword: viewPassword
  });
}

function handleAddWhitelistEmail_(req) {
  if (!requireOwner_(req.token)) {
    return jsonResponse_({ ok: false, error: '僅限資料庫擁有者可新增白名單', code: 'FORBIDDEN' });
  }
  const email = String(req.email || '').trim().toLowerCase();
  const role = req.role === 'guest' ? 'guest' : 'admin';

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return jsonResponse_({ ok: false, error: '請輸入正確的 Gmail 信箱格式' });
  }

  const props = PropertiesService.getScriptProperties();
  const ownerEmail = getOwnerEmail_(props);
  if (email === ownerEmail) {
    return jsonResponse_({ ok: false, error: '此帳號已是擁有者，無需重複加入' });
  }

  let admins = parseEmailList_(props.getProperty('ADMIN_EMAILS')).filter(function (e) { return e !== email; });
  let viewers = parseEmailList_(props.getProperty('VIEWER_EMAILS')).filter(function (e) { return e !== email; });

  if (role === 'admin') {
    admins.push(email);
  } else {
    viewers.push(email);
  }

  props.setProperty('ADMIN_EMAILS', admins.join(', '));
  props.setProperty('VIEWER_EMAILS', viewers.join(', '));

  const displayAdmins = admins.slice();
  if (ownerEmail && displayAdmins.indexOf(ownerEmail) === -1) {
    displayAdmins.unshift(ownerEmail);
  }

  return jsonResponse_({
    ok: true,
    ownerEmail: ownerEmail,
    admins: displayAdmins,
    viewers: viewers
  });
}

function handleRemoveWhitelistEmail_(req) {
  if (!requireOwner_(req.token)) {
    return jsonResponse_({ ok: false, error: '僅限資料庫擁有者可移除白名單', code: 'FORBIDDEN' });
  }
  const email = String(req.email || '').trim().toLowerCase();
  const props = PropertiesService.getScriptProperties();
  const ownerEmail = getOwnerEmail_(props);

  if (email === ownerEmail) {
    return jsonResponse_({ ok: false, error: '無法移除擁有者本人的帳號' });
  }

  const admins = parseEmailList_(props.getProperty('ADMIN_EMAILS')).filter(function (e) { return e !== email; });
  const viewers = parseEmailList_(props.getProperty('VIEWER_EMAILS')).filter(function (e) { return e !== email; });

  props.setProperty('ADMIN_EMAILS', admins.join(', '));
  props.setProperty('VIEWER_EMAILS', viewers.join(', '));

  const displayAdmins = admins.slice();
  if (ownerEmail && displayAdmins.indexOf(ownerEmail) === -1) {
    displayAdmins.unshift(ownerEmail);
  }

  return jsonResponse_({
    ok: true,
    ownerEmail: ownerEmail,
    admins: displayAdmins,
    viewers: viewers
  });
}

function handleUpdateViewPassword_(req) {
  if (!requireOwner_(req.token)) {
    return jsonResponse_({ ok: false, error: '僅限資料庫擁有者可修改瀏覽密碼', code: 'FORBIDDEN' });
  }
  const newPassword = String(req.password || '').trim();
  if (newPassword.length < 4) {
    return jsonResponse_({ ok: false, error: '瀏覽密碼至少需 4 個字元' });
  }
  PropertiesService.getScriptProperties().setProperty('VIEW_PASSWORD', newPassword);
  return jsonResponse_({ ok: true, viewPassword: newPassword });
}

function handleOrganizeExistingFiles_(req) {
  if (!requireOwner_(req.token)) {
    return jsonResponse_({ ok: false, error: '僅限資料庫擁有者可整理雲端檔案', code: 'FORBIDDEN' });
  }

  const root = getRootUploadFolder_();
  const sheet = getSheet_();
  const lastRow = sheet.getLastRow();
  let movedCount = 0;
  let skippedCount = 0;
  const touchedFolders = {};

  if (lastRow > 1) {
    const values = sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getValues();
    for (var i = 0; i < values.length; i++) {
      var item = rowToItem_(values[i]);
      if (!item.title && !item.id) continue;

      var tasks = [];
      var imgIdx = 0;
      (item.images || []).forEach(function (u) {
        var fid = extractDriveId_(u);
        if (fid) {
          imgIdx++;
          tasks.push({ fileId: fid, mediaType: 'image', seq: imgIdx });
        }
      });
      var vidIdx = 0;
      (item.videos || []).forEach(function (u) {
        var fid = extractDriveId_(u);
        if (fid) {
          vidIdx++;
          tasks.push({ fileId: fid, mediaType: 'video', seq: vidIdx });
        }
      });
      var audIdx = 0;
      (item.audios || []).forEach(function (u) {
        var fid = extractDriveId_(u);
        if (fid) {
          audIdx++;
          tasks.push({ fileId: fid, mediaType: 'audio', seq: audIdx });
        }
      });
      var pdfId = extractDriveId_(item.pdfUrl || '');
      if (pdfId) tasks.push({ fileId: pdfId, mediaType: 'pdf', seq: 1 });

      var primaryCategory = String(item.category || '').split(/[,，、]+/)[0].trim();

      tasks.forEach(function (t) {
        try {
          var file = DriveApp.getFileById(t.fileId);
          var info = getOrCreateItemFolder_(item.title, t.mediaType);
          var targetFolder = info.sub;
          var targetId = targetFolder.getId();

          // 檢查是否已經在目標資料夾內
          var alreadyIn = false;
          var parents = file.getParents();
          while (parents.hasNext()) {
            if (parents.next().getId() === targetId) {
              alreadyIn = true;
              break;
            }
          }
          if (!alreadyIn) {
            file.moveTo(targetFolder);
            movedCount++;
          } else {
            skippedCount++;
          }

          // 自動重新命名為「分類名稱-文章標題-01.ext」
          var desiredName = buildStandardFileName_(
            primaryCategory,
            item.title,
            t.seq,
            file.getName(),
            file.getMimeType()
          );
          if (desiredName && file.getName() !== desiredName) {
            file.setName(desiredName);
          }

          touchedFolders[targetId] = true;
        } catch (e) {
          skippedCount++;
        }
      });
    }
  }

  return jsonResponse_({
    ok: true,
    movedCount: movedCount,
    skippedCount: skippedCount,
    folderCount: Object.keys(touchedFolders).length,
    rootName: root.getName(),
    rootUrl: 'https://drive.google.com/drive/folders/' + root.getId()
  });
}

/* ============================================================================
 * 資料表讀寫 CRUD
 * ============================================================================ */

function handleListItems_(req) {
  const session = requireAuth_(req.token, false);
  if (!session) return jsonResponse_({ ok: false, error: '未授權或登入已過期', code: 'UNAUTHORIZED' });

  const sheet = getSheet_();
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) {
    return jsonResponse_({
      ok: true,
      items: [],
      hiddenCategories: getHiddenCategories_(),
      serverTime: new Date().toISOString()
    });
  }

  const values = sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getValues();
  const items = [];
  let needsWriteBack = false;

  for (var i = 0; i < values.length; i++) {
    var row = values[i];
    // 略過完全空白列
    var hasContent = row.some(function (cell) { return String(cell || '').trim() !== ''; });
    if (!hasContent) continue;

    // 若使用者直接在 Google Sheet 新增列但忘記填 id 或 shareToken，自動補齊
    if (!String(row[0] || '').trim()) {
      row[0] = generateId_();
      sheet.getRange(i + 2, 1).setValue(row[0]);
      needsWriteBack = true;
    }
    if (!String(row[13] || '').trim()) {
      row[13] = generateToken_(12);
      sheet.getRange(i + 2, 14).setValue(row[13]);
      needsWriteBack = true;
    }
    if (!String(row[14] || '').trim()) {
      row[14] = new Date().toISOString();
      sheet.getRange(i + 2, 15).setValue(row[14]);
      needsWriteBack = true;
    }

    items.push(rowToItem_(row));
  }

  if (needsWriteBack) {
    SpreadsheetApp.flush();
  }

  return jsonResponse_({
    ok: true,
    items: items,
    hiddenCategories: getHiddenCategories_(),
    serverTime: new Date().toISOString()
  });
}

function getHiddenCategories_() {
  try {
    const raw = PropertiesService.getScriptProperties().getProperty('HIDDEN_CATEGORIES') || '[]';
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.map(function (s) { return String(s || '').trim(); }).filter(Boolean) : [];
  } catch (e) {
    return [];
  }
}

function handleDeleteCategory_(req) {
  const session = requireAuth_(req.token, true);
  if (!session) return jsonResponse_({ ok: false, error: '需要管理員權限才能刪除分類', code: 'FORBIDDEN' });

  const targetCat = String(req.category || '').trim();
  if (!targetCat) return jsonResponse_({ ok: false, error: '缺少分類名稱' });

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const props = PropertiesService.getScriptProperties();
    const hidden = getHiddenCategories_();
    if (hidden.indexOf(targetCat) === -1) {
      hidden.push(targetCat);
      props.setProperty('HIDDEN_CATEGORIES', JSON.stringify(hidden));
    }

    const sheet = getSheet_();
    const lastRow = sheet.getLastRow();
    let updatedCount = 0;
    if (lastRow > 1) {
      const catRange = sheet.getRange(2, 4, lastRow - 1, 1);
      const vals = catRange.getValues();
      let dirty = false;
      for (var i = 0; i < vals.length; i++) {
        var raw = String(vals[i][0] || '').trim();
        if (!raw) continue;
        var list = raw.split(/[,，、\r\n]+/).map(function (s) { return s.trim(); }).filter(Boolean);
        var next = list.filter(function (c) { return c !== targetCat; });
        if (next.length !== list.length) {
          vals[i][0] = next.join(', ');
          updatedCount++;
          dirty = true;
        }
      }
      if (dirty) {
        catRange.setValues(vals);
        SpreadsheetApp.flush();
      }
    }

    return jsonResponse_({
      ok: true,
      category: targetCat,
      hiddenCategories: hidden,
      updatedCount: updatedCount
    });
  } finally {
    lock.releaseLock();
  }
}

function handleSaveItem_(req) {
  const session = requireAuth_(req.token, true);
  if (!session) return jsonResponse_({ ok: false, error: '需要管理員權限才能編輯資料', code: 'FORBIDDEN' });

  const input = req.item || {};
  if (!String(input.title || '').trim()) {
    return jsonResponse_({ ok: false, error: '標題為必填欄位' });
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sheet = getSheet_();
    const lastRow = sheet.getLastRow();
    const now = new Date().toISOString();

    let targetRowIndex = -1;
    let existingShareToken = '';

    if (input.id && lastRow > 1) {
      const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
      for (var i = 0; i < ids.length; i++) {
        if (String(ids[i][0]).trim() === String(input.id).trim()) {
          targetRowIndex = i + 2;
          existingShareToken = String(sheet.getRange(targetRowIndex, 14).getValue() || '').trim();
          break;
        }
      }
    }

    const id = targetRowIndex !== -1 ? String(input.id).trim() : generateId_();
    const shareToken = existingShareToken || generateToken_(12);
    const imagesStr = Array.isArray(input.images)
      ? input.images.map(function (s) { return String(s || '').trim(); }).filter(Boolean).join('\n')
      : String(input.images || '').trim();

    const tagsStr = Array.isArray(input.tags)
      ? input.tags.map(function (s) { return String(s || '').trim(); }).filter(Boolean).join(', ')
      : String(input.tags || '').trim();

    const videosStr = Array.isArray(input.videos)
      ? input.videos.map(function (s) { return String(s || '').trim(); }).filter(Boolean).join('\n')
      : String(input.videoUrl || '').trim();

    const audiosStr = Array.isArray(input.audios)
      ? input.audios.map(function (s) { return String(s || '').trim(); }).filter(Boolean).join('\n')
      : String(input.audioUrl || '').trim();

    const rowData = [
      id,
      String(input.title || '').trim(),
      String(input.product || '').trim(),
      String(input.category || '營養保健').trim(),
      String(input.contentType || '產品資料').trim(),
      tagsStr,
      String(input.summary || '').trim(),
      imagesStr,
      String(input.pdfUrl || '').trim(),
      videosStr,
      String(input.externalUrl || '').trim(),
      Boolean(input.featured),
      input.allowShare === false ? false : true,
      shareToken,
      now,
      audiosStr
    ];

    // 若舊試算表還沒有第 16 欄 (audioUrl) 表頭，自動補上
    if (sheet.getLastColumn() < HEADERS.length) {
      sheet.getRange(1, HEADERS.length).setValue('audioUrl').setFontWeight('bold').setBackground('#0f2942').setFontColor('#ffffff');
    }

    if (targetRowIndex !== -1) {
      sheet.getRange(targetRowIndex, 1, 1, HEADERS.length).setValues([rowData]);
    } else {
      sheet.appendRow(rowData);
    }

    // 若管理員主動儲存某個先前曾刪除的分類，自動從 HIDDEN_CATEGORIES 解除隱藏
    const savedCats = String(input.category || '')
      .split(/[,，、\r\n]+/)
      .map(function (s) { return s.trim(); })
      .filter(Boolean);
    if (savedCats.length > 0) {
      const hidden = getHiddenCategories_();
      const nextHidden = hidden.filter(function (c) { return savedCats.indexOf(c) === -1; });
      if (nextHidden.length !== hidden.length) {
        PropertiesService.getScriptProperties().setProperty('HIDDEN_CATEGORIES', JSON.stringify(nextHidden));
      }
    }

    return jsonResponse_({
      ok: true,
      item: rowToItem_(rowData)
    });
  } finally {
    lock.releaseLock();
  }
}

function handleDeleteItem_(req) {
  const session = requireAuth_(req.token, true);
  if (!session) return jsonResponse_({ ok: false, error: '需要管理員權限才能刪除資料', code: 'FORBIDDEN' });

  const id = String(req.id || '').trim();
  if (!id) return jsonResponse_({ ok: false, error: '缺少資料 ID' });

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sheet = getSheet_();
    const lastRow = sheet.getLastRow();
    if (lastRow <= 1) return jsonResponse_({ ok: false, error: '找不到該筆資料' });

    const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (var i = 0; i < ids.length; i++) {
      if (String(ids[i][0]).trim() === id) {
        sheet.deleteRow(i + 2);
        return jsonResponse_({ ok: true, id: id });
      }
    }
    return jsonResponse_({ ok: false, error: '找不到該筆資料' });
  } finally {
    lock.releaseLock();
  }
}

/* ============================================================================
 * Google Drive 檔案上傳與離線代理讀取
 * ============================================================================ */

function getRootUploadFolder_() {
  const props = PropertiesService.getScriptProperties();
  const folderId = props.getProperty('WEICHEN_YIJIE_FOLDER_ID');
  if (folderId) {
    try {
      return DriveApp.getFolderById(folderId);
    } catch (e) {
      // 資料夾被刪除則重新建立
    }
  }
  const existing = DriveApp.getFoldersByName(UPLOAD_FOLDER_NAME);
  const folder = existing.hasNext() ? existing.next() : DriveApp.createFolder(UPLOAD_FOLDER_NAME);
  props.setProperty('WEICHEN_YIJIE_FOLDER_ID', folder.getId());
  // 自動預先建好「照片」、「影片」與「錄音」主資料夾
  getOrCreateChildFolder_(folder, '照片');
  getOrCreateChildFolder_(folder, '影片');
  getOrCreateChildFolder_(folder, '錄音');
  return folder;
}

function getOrCreateChildFolder_(parent, name) {
  const it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}

function getOrCreateItemFolder_(rawName, mediaType) {
  const root = getRootUploadFolder_();
  const bucketName =
    mediaType === 'video' ? '影片'
    : mediaType === 'audio' ? '錄音'
    : mediaType === 'pdf' ? '檔案'
    : '照片';
  const bucketFolder = getOrCreateChildFolder_(root, bucketName);

  let safeName = String(rawName || '')
    .replace(/[\\/:*?"<>|\r\n]+/g, ' ')
    .trim()
    .slice(0, 60);
  if (!safeName) {
    const d = new Date();
    safeName = '未命名資料_' + d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
  }
  const sub = getOrCreateChildFolder_(bucketFolder, safeName);
  try {
    sub.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } catch (e) {}
  return { sub: sub, bucketName: bucketName };
}

function handleEnsureItemFolder_(req) {
  const session = requireAuth_(req.token, true);
  if (!session) return jsonResponse_({ ok: false, error: '需要管理員權限', code: 'FORBIDDEN' });

  const mediaType = req.mediaType || 'video';
  const res = getOrCreateItemFolder_(req.folderName || '', mediaType);
  const id = res.sub.getId();
  return jsonResponse_({
    ok: true,
    folderId: id,
    folderName: res.sub.getName(),
    bucketName: res.bucketName,
    folderPath: UPLOAD_FOLDER_NAME + '/' + res.bucketName + '/' + res.sub.getName(),
    folderUrl: 'https://drive.google.com/drive/folders/' + id
  });
}

function sanitizeFilePart_(str, maxLen) {
  return String(str || '')
    .replace(/[\\/:*?"<>|\r\n]+/g, '')
    .replace(/\s+/g, '')
    .trim()
    .slice(0, maxLen || 40);
}

function getFileExtension_(originalName, mimeType) {
  var name = String(originalName || '').trim();
  var m = name.match(/\.([a-zA-Z0-9]{2,5})$/);
  if (m && m[1]) return '.' + m[1].toLowerCase();
  var mt = String(mimeType || '').toLowerCase();
  if (mt.indexOf('jpeg') !== -1 || mt.indexOf('jpg') !== -1) return '.jpg';
  if (mt.indexOf('png') !== -1) return '.png';
  if (mt.indexOf('webp') !== -1) return '.webp';
  if (mt.indexOf('gif') !== -1) return '.gif';
  if (mt.indexOf('mp4') !== -1) return '.mp4';
  if (mt.indexOf('quicktime') !== -1) return '.mov';
  if (mt.indexOf('webm') !== -1) return '.webm';
  if (mt.indexOf('pdf') !== -1) return '.pdf';
  if (mt.indexOf('mpeg') !== -1 || mt.indexOf('mp3') !== -1) return '.mp3';
  if (mt.indexOf('mp4a') !== -1 || mt.indexOf('m4a') !== -1) return '.m4a';
  return '';
}

function getNextFolderSeq_(folder) {
  var count = 0;
  var files = folder.getFiles();
  while (files.hasNext()) {
    files.next();
    count++;
  }
  return count + 1;
}

function buildStandardFileName_(categoryName, titleName, seqNum, originalName, mimeType) {
  var catPart = sanitizeFilePart_(String(categoryName || '').split(/[,，、]+/)[0], 20);
  var titlePart = sanitizeFilePart_(titleName, 36);
  var ext = getFileExtension_(originalName, mimeType);
  var seqStr = String(seqNum || 1).padStart(2, '0');

  var parts = [];
  if (catPart) parts.push(catPart);
  if (titlePart) parts.push(titlePart);
  if (parts.length === 0) parts.push('未命名檔案');
  parts.push(seqStr);

  return parts.join('-') + ext;
}

/**
 * 擁有者預授權大檔直傳（突破 22MB 上限，且任何管理員上傳皆存進擁有者的 5TB 空間）
 */
function handleInitResumableUpload_(req) {
  const session = requireAuth_(req.token, true);
  if (!session) return jsonResponse_({ ok: false, error: '需要管理員權限才能上傳檔案', code: 'FORBIDDEN' });

  const origName = String(req.fileName || ('video_' + Date.now() + '.mp4')).trim();
  const mimeType = String(req.mimeType || 'video/mp4').trim();
  const origin = String(req.origin || '').trim();
  const mediaType = req.mediaType ||
    (mimeType.indexOf('video/') === 0 ? 'video'
    : mimeType.indexOf('audio/') === 0 ? 'audio'
    : mimeType === 'application/pdf' ? 'pdf' : 'image');

  const folderInfo = getOrCreateItemFolder_(req.folderName || '', mediaType);
  const targetFolder = folderInfo.sub;
  const seq = getNextFolderSeq_(targetFolder);
  const standardName = buildStandardFileName_(req.categoryName || '', req.folderName || '', seq, origName, mimeType);

  const metadata = {
    name: standardName,
    parents: [targetFolder.getId()]
  };

  const headers = {
    Authorization: 'Bearer ' + ScriptApp.getOAuthToken(),
    'Content-Type': 'application/json; charset=UTF-8',
    'X-Upload-Content-Type': mimeType
  };
  if (origin) {
    headers['Origin'] = origin;
  }

  const res = UrlFetchApp.fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable',
    {
      method: 'post',
      headers: headers,
      payload: JSON.stringify(metadata),
      muteHttpExceptions: true
    }
  );

  const code = res.getResponseCode();
  const resHeaders = res.getAllHeaders();
  const uploadUrl = resHeaders['Location'] || resHeaders['location'] || '';

  if (code < 200 || code >= 300 || !uploadUrl) {
    return jsonResponse_({
      ok: false,
      error: '無法建立雲端直傳通道 (HTTP ' + code + ')：' + res.getContentText().slice(0, 200)
    });
  }

  return jsonResponse_({
    ok: true,
    uploadUrl: uploadUrl,
    folderName: targetFolder.getName(),
    folderPath: UPLOAD_FOLDER_NAME + '/' + folderInfo.bucketName + '/' + targetFolder.getName()
  });
}

function handleFinalizeUploadedFile_(req) {
  const session = requireAuth_(req.token, true);
  if (!session) return jsonResponse_({ ok: false, error: '需要管理員權限', code: 'FORBIDDEN' });

  const fileId = String(req.fileId || '').trim();
  if (!fileId) return jsonResponse_({ ok: false, error: '缺少檔案 ID' });

  const file = DriveApp.getFileById(fileId);
  try {
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } catch (e) {}

  return jsonResponse_({
    ok: true,
    fileId: fileId,
    driveUrl: 'https://drive.google.com/file/d/' + fileId + '/view',
    fileName: file.getName(),
    mimeType: file.getMimeType(),
    size: file.getSize()
  });
}

function handleUploadFile_(req) {
  const session = requireAuth_(req.token, true);
  if (!session) return jsonResponse_({ ok: false, error: '需要管理員權限才能上傳檔案', code: 'FORBIDDEN' });

  const base64 = String(req.base64 || '').trim();
  const mimeType = String(req.mimeType || 'application/octet-stream').trim();
  const fileName = String(req.fileName || ('upload_' + Date.now())).trim();

  if (!base64) return jsonResponse_({ ok: false, error: '缺少檔案內容' });

  const mediaType = req.mediaType ||
    (mimeType.indexOf('video/') === 0 ? 'video'
    : mimeType.indexOf('audio/') === 0 ? 'audio'
    : mimeType === 'application/pdf' ? 'pdf' : 'image');
  const folderInfo = getOrCreateItemFolder_(req.folderName || '', mediaType);
  const targetFolder = folderInfo.sub;

  const bytes = Utilities.base64Decode(base64);
  if (bytes.length > MAX_PROXY_BYTES) {
    return jsonResponse_({ ok: false, error: '檔案超過大小上限 (25MB)' });
  }

  const seq = getNextFolderSeq_(targetFolder);
  const standardName = buildStandardFileName_(req.categoryName || '', req.folderName || '', seq, fileName, mimeType);
  const blob = Utilities.newBlob(bytes, mimeType, standardName);
  const file = targetFolder.createFile(blob);

  // 設為知道連結的使用者可檢視（方便直接點開或分享）
  try {
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } catch (e) {
    // 若網域原則限制外部共享，仍可透過本 API 代理讀取
  }

  const fileId = file.getId();
  return jsonResponse_({
    ok: true,
    fileId: fileId,
    driveUrl: 'https://drive.google.com/file/d/' + fileId + '/view',
    folderName: targetFolder.getName(),
    folderPath: UPLOAD_FOLDER_NAME + '/' + folderInfo.bucketName + '/' + targetFolder.getName(),
    folderUrl: 'https://drive.google.com/drive/folders/' + targetFolder.getId(),
    fileName: file.getName(),
    mimeType: file.getMimeType(),
    size: file.getSize()
  });
}

function handleGetFile_(req) {
  const session = requireAuth_(req.token, false);
  if (!session) return jsonResponse_({ ok: false, error: '未授權或登入已過期', code: 'UNAUTHORIZED' });

  const fileId = extractDriveId_(req.fileId || req.url || '');
  if (!fileId) return jsonResponse_({ ok: false, error: '無效的 Google Drive 檔案 ID' });

  return readDriveFileAsBase64_(fileId);
}

function handleGetFileMeta_(req) {
  const session = requireAuth_(req.token, false);
  if (!session) return jsonResponse_({ ok: false, error: '未授權或登入已過期', code: 'UNAUTHORIZED' });

  const fileId = extractDriveId_(req.fileId || req.url || '');
  if (!fileId) return jsonResponse_({ ok: false, error: '無效的 Google Drive 檔案 ID' });
  return readDriveFileMeta_(fileId);
}

function handleGetFileChunk_(req) {
  const session = requireAuth_(req.token, false);
  if (!session) return jsonResponse_({ ok: false, error: '未授權或登入已過期', code: 'UNAUTHORIZED' });

  const fileId = extractDriveId_(req.fileId || req.url || '');
  if (!fileId) return jsonResponse_({ ok: false, error: '無效的 Google Drive 檔案 ID' });
  return readDriveFileChunk_(fileId, Number(req.start || 0), Number(req.end || 0));
}

/* ============================================================================
 * 單篇免密碼公開分享 API
 * ============================================================================ */

function handleGetPublicItem_(req) {
  const id = String(req.id || '').trim();
  const shareToken = String(req.shareToken || '').trim();
  if (!id || !shareToken) {
    return jsonResponse_({ ok: false, error: '分享連結不完整或已失效' });
  }

  const item = findPublicItem_(id, shareToken);
  if (!item) {
    return jsonResponse_({ ok: false, error: '此分享頁面不存在或已關閉公開分享' });
  }

  return jsonResponse_({ ok: true, item: item });
}

function handleGetPublicFile_(req) {
  const id = String(req.id || '').trim();
  const shareToken = String(req.shareToken || '').trim();
  const targetFileId = extractDriveId_(req.fileId || req.url || '');

  if (!id || !shareToken || !targetFileId) {
    return jsonResponse_({ ok: false, error: '無效的公開檔案請求' });
  }

  const item = findPublicItem_(id, shareToken);
  if (!item) {
    return jsonResponse_({ ok: false, error: '此分享頁面已失效' });
  }

  // 嚴格檢查：只允許讀取「該單篇資料所屬」的圖片、PDF 或錄音，防止越權讀取其他檔案
  const allowedIds = [];
  (item.images || []).forEach(function (u) {
    const fid = extractDriveId_(u);
    if (fid) allowedIds.push(fid);
  });
  (item.audios || []).forEach(function (u) {
    const fid = extractDriveId_(u);
    if (fid) allowedIds.push(fid);
  });
  const pdfFid = extractDriveId_(item.pdfUrl || '');
  if (pdfFid) allowedIds.push(pdfFid);

  if (allowedIds.indexOf(targetFileId) === -1) {
    return jsonResponse_({ ok: false, error: '無權讀取此檔案' });
  }

  return readDriveFileAsBase64_(targetFileId);
}

function verifyPublicFileAccess_(req) {
  const id = String(req.id || '').trim();
  const shareToken = String(req.shareToken || '').trim();
  const targetFileId = extractDriveId_(req.fileId || req.url || '');
  if (!id || !shareToken || !targetFileId) return '';
  const item = findPublicItem_(id, shareToken);
  if (!item) return '';
  const allowedIds = [];
  (item.images || []).forEach(function (u) {
    const fid = extractDriveId_(u);
    if (fid) allowedIds.push(fid);
  });
  (item.audios || []).forEach(function (u) {
    const fid = extractDriveId_(u);
    if (fid) allowedIds.push(fid);
  });
  const pdfFid = extractDriveId_(item.pdfUrl || '');
  if (pdfFid) allowedIds.push(pdfFid);
  return allowedIds.indexOf(targetFileId) !== -1 ? targetFileId : '';
}

function handleGetPublicFileMeta_(req) {
  const fileId = verifyPublicFileAccess_(req);
  if (!fileId) return jsonResponse_({ ok: false, error: '無權讀取此檔案' });
  return readDriveFileMeta_(fileId);
}

function handleGetPublicFileChunk_(req) {
  const fileId = verifyPublicFileAccess_(req);
  if (!fileId) return jsonResponse_({ ok: false, error: '無權讀取此檔案' });
  return readDriveFileChunk_(fileId, Number(req.start || 0), Number(req.end || 0));
}

function findPublicItem_(id, shareToken) {
  const sheet = getSheet_();
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return null;

  const values = sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getValues();
  for (var i = 0; i < values.length; i++) {
    var row = values[i];
    if (String(row[0] || '').trim() === id) {
      var item = rowToItem_(row);
      if (item.allowShare && item.shareToken && item.shareToken === shareToken) {
        return item;
      }
      return null;
    }
  }
  return null;
}

/* ============================================================================
 * 內部工具函式
 * ============================================================================ */

function readDriveFileMeta_(fileId) {
  try {
    const file = DriveApp.getFileById(fileId);
    return jsonResponse_({
      ok: true,
      fileId: fileId,
      fileName: file.getName(),
      mimeType: file.getMimeType() || 'audio/mpeg',
      size: file.getSize()
    });
  } catch (err) {
    return jsonResponse_({ ok: false, error: '無法取得檔案資訊：' + err.message });
  }
}

function readDriveFileChunk_(fileId, start, end) {
  try {
    const s = Math.max(0, Math.floor(start || 0));
    const e = Math.max(s, Math.floor(end || (s + 6 * 1024 * 1024 - 1)));
    const res = UrlFetchApp.fetch(
      'https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(fileId) + '?alt=media',
      {
        headers: {
          Authorization: 'Bearer ' + ScriptApp.getOAuthToken(),
          Range: 'bytes=' + s + '-' + e
        },
        muteHttpExceptions: true
      }
    );
    const code = res.getResponseCode();
    if (code !== 200 && code !== 206) {
      return jsonResponse_({ ok: false, error: '分段讀取失敗 (HTTP ' + code + ')' });
    }
    const bytes = res.getContent();
    return jsonResponse_({
      ok: true,
      start: s,
      length: bytes.length,
      base64: Utilities.base64Encode(bytes)
    });
  } catch (err) {
    return jsonResponse_({ ok: false, error: '分段讀取錯誤：' + err.message });
  }
}

function readDriveFileAsBase64_(fileId) {
  try {
    const file = DriveApp.getFileById(fileId);
    const size = file.getSize();
    if (size > MAX_PROXY_BYTES) {
      return jsonResponse_({ ok: false, error: '檔案超過 20MB，請改以線上連結開啟' });
    }
    const blob = file.getBlob();
    const base64 = Utilities.base64Encode(blob.getBytes());
    return jsonResponse_({
      ok: true,
      fileId: fileId,
      fileName: file.getName(),
      mimeType: blob.getContentType() || file.getMimeType(),
      size: size,
      base64: base64
    });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      error: '無法讀取 Google Drive 檔案（請確認檔案存在且你有權限）：' + err.message
    });
  }
}

function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    throw new Error('找不到「' + SHEET_NAME + '」工作表，請先在 Apps Script 執行一次 setupDatabase()');
  }
  return sheet;
}

function rowToItem_(row) {
  const rawImages = String(row[7] || '').trim();
  let images = [];
  if (rawImages) {
    if (rawImages.indexOf('[') === 0) {
      try {
        const parsed = JSON.parse(rawImages);
        if (Array.isArray(parsed)) images = parsed;
      } catch (e) {
        images = rawImages.split(/[\r\n,]+/);
      }
    } else {
      images = rawImages.split(/[\r\n,]+/);
    }
  }
  images = images.map(function (s) { return String(s || '').trim(); }).filter(Boolean);

  const tags = String(row[5] || '')
    .split(/[,，、\r\n]+/)
    .map(function (s) { return s.trim(); })
    .filter(Boolean);

  const rawVideos = String(row[9] || '').trim();
  const videos = rawVideos
    ? rawVideos.split(/[\r\n,]+/).map(function (s) { return s.trim(); }).filter(Boolean)
    : [];

  const rawAudios = String(row[15] || '').trim();
  const audios = rawAudios
    ? rawAudios.split(/[\r\n,]+/).map(function (s) { return s.trim(); }).filter(Boolean)
    : [];

  return {
    id: String(row[0] || '').trim(),
    title: String(row[1] || '').trim(),
    product: String(row[2] || '').trim(),
    category: String(row[3] || '').trim(),
    contentType: String(row[4] || '產品資料').trim(),
    tags: tags,
    summary: String(row[6] || '').trim(),
    images: images,
    pdfUrl: String(row[8] || '').trim(),
    videoUrl: videos[0] || '',
    videos: videos,
    audioUrl: audios[0] || '',
    audios: audios,
    externalUrl: String(row[10] || '').trim(),
    featured: parseBool_(row[11], false),
    allowShare: parseBool_(row[12], true),
    shareToken: String(row[13] || '').trim(),
    updatedAt: row[14] instanceof Date ? row[14].toISOString() : String(row[14] || '')
  };
}

function parseBool_(val, defaultVal) {
  if (val === true || val === false) return val;
  const s = String(val || '').trim().toUpperCase();
  if (s === 'TRUE' || s === 'YES' || s === '1' || s === '是') return true;
  if (s === 'FALSE' || s === 'NO' || s === '0' || s === '否') return false;
  return defaultVal;
}

function extractDriveId_(input) {
  const s = String(input || '').trim();
  if (!s) return '';
  if (/^[a-zA-Z0-9_-]{20,}$/.test(s)) return s;
  const patterns = [
    /\/file\/d\/([a-zA-Z0-9_-]{20,})/,
    /[?&]id=([a-zA-Z0-9_-]{20,})/,
    /\/d\/([a-zA-Z0-9_-]{20,})/
  ];
  for (var i = 0; i < patterns.length; i++) {
    var m = s.match(patterns[i]);
    if (m && m[1]) return m[1];
  }
  return '';
}

function signToken_(payloadObj) {
  const secret = PropertiesService.getScriptProperties().getProperty('TOKEN_SECRET') || 'fallback-secret';
  const payloadStr = Utilities.base64EncodeWebSafe(JSON.stringify(payloadObj));
  const sigBytes = Utilities.computeHmacSha256Signature(payloadStr, secret);
  const sigStr = Utilities.base64EncodeWebSafe(sigBytes);
  return payloadStr + '.' + sigStr;
}

function verifyToken_(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const secret = PropertiesService.getScriptProperties().getProperty('TOKEN_SECRET') || 'fallback-secret';
  const expectedSig = Utilities.base64EncodeWebSafe(
    Utilities.computeHmacSha256Signature(parts[0], secret)
  );
  if (parts[1] !== expectedSig) return null;

  try {
    const jsonStr = Utilities.newBlob(Utilities.base64DecodeWebSafe(parts[0])).getDataAsString();
    const payload = JSON.parse(jsonStr);
    if (!payload.exp || Date.now() > payload.exp) return null;
    return payload;
  } catch (e) {
    return null;
  }
}

function requireAuth_(token, requireAdmin) {
  const session = verifyToken_(token);
  if (!session) return null;

  // 若為 Google 白名單帳號登入，即時重查白名單確保降級/移除立刻生效
  if (session.email) {
    const email = String(session.email).trim().toLowerCase();
    const props = PropertiesService.getScriptProperties();
    const ownerEmail = getOwnerEmail_(props);
    const admins = parseEmailList_(props.getProperty('ADMIN_EMAILS'));
    const viewers = parseEmailList_(props.getProperty('VIEWER_EMAILS'));
    const isOwner = Boolean(ownerEmail && email === ownerEmail);
    const isAdmin = isOwner || admins.indexOf(email) !== -1;
    const isViewer = viewers.indexOf(email) !== -1;
    if (!isAdmin && !isViewer) return null;
    session.isOwner = isOwner;
    session.role = isAdmin ? 'admin' : 'guest';
  }

  if (requireAdmin && session.role !== 'admin') return null;
  return session;
}

function generateId_() {
  return 'item_' + Date.now() + '_' + generateToken_(4);
}

function generateToken_(len) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  let out = '';
  for (var i = 0; i < len; i++) {
    out += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return out;
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
