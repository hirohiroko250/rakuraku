/**
 * 名大SKY らくらく自動登録 Webhookサーバー
 *
 * フロー:
 * 1. GAS(form_handler.gs) がフォーム送信時にWebhookを呼び出す
 * 2. スプレッドシートから「要登録」データを取得
 * 3. 文字数制限チェック → 超過時はTelegramで確認
 * 4. 承認後、CSV生成→ZIP→らくらくアップロード
 * 5. スプレッドシートのステータス更新
 */

const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer');

const wait = ms => new Promise(r => setTimeout(r, ms));

// ========== 設定 ==========
const PORT = 3456;
const TELEGRAM_TOKEN = '8747647853:AAGdZh8StRFPie6Q9fUsLCecojSCqhMgpho';
const TELEGRAM_CHAT_ID = '-5016632212';

const RAKURAKU_LOGIN = 'https://www.anyschool.jp/rakuraku_eduplus/k/menu.aspx';
const RAKURAKU_UPLOAD_URL = 'https://www.anyschool.jp/rakuraku_eduplus/k/file_upload.aspx?mode=3';
const RAKURAKU_USER_LIST = 'https://www.anyschool.jp/rakuraku_eduplus/k/user_list.aspx';
const RAKURAKU_ID = process.env.RAKURAKU_ID || 'arima';
const RAKURAKU_PW = process.env.RAKURAKU_PW || 'b87w';

const SPREADSHEET_ID = '1QPkrGT_cNe49ugEfSZ_oc5PWOXSqD8JNSBw6uM6jIXM';
const SHEET_RAKURAKU = 'らくらく登録用';
const SHEET_ALL = '全件一覧';

// clasp認証情報
const clasprc = JSON.parse(fs.readFileSync(path.join(require('os').homedir(), '.clasprc.json'), 'utf8'));
const OAUTH_CLIENT_ID = clasprc.tokens.default.client_id;
const OAUTH_CLIENT_SECRET = clasprc.tokens.default.client_secret;
const OAUTH_REFRESH_TOKEN = clasprc.tokens.default.refresh_token;

// 文字数制限（size属性ベース）
const FIELD_LIMITS = {
  '塾名': 20,
  '塾名（ヨミ）': 20,
  '代表者名': 20,
  '代表者名（ヨミ）': 20,
  '請求書宛名（会社名）': 20,
  '請求書宛名（ヨミ）': 20,
  '本社所在地 住所': 60,
  '法人 電話番号': 20,
  '窓口ご担当者名': 20,
  '窓口ご担当者 メールアドレス': 20,
  '法人 メールアドレス': 20,
};

// 承認待ちキュー
const pendingApprovals = new Map();
let telegramOffset = 0;

// ========== Google Sheets アクセス（CSV Export + API） ==========
async function getAccessToken() {
  return new Promise((resolve, reject) => {
    const postData = `client_id=${encodeURIComponent(OAUTH_CLIENT_ID)}&client_secret=${encodeURIComponent(OAUTH_CLIENT_SECRET)}&refresh_token=${encodeURIComponent(OAUTH_REFRESH_TOKEN)}&grant_type=refresh_token`;
    const req = https.request({
      hostname: 'oauth2.googleapis.com',
      path: '/token',
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    }, res => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => {
        try { resolve(JSON.parse(data).access_token); }
        catch (e) { reject(new Error('トークン取得失敗')); }
      });
    });
    req.on('error', reject);
    req.write(postData);
    req.end();
  });
}

// シートGIDキャッシュ
let sheetGidCache = null;

async function getSheetGids() {
  if (sheetGidCache) return sheetGidCache;
  sheetGidCache = {
    '全件一覧': 0,
    'らくらく登録用': 717554692,
    'eduplus+': 1861387178,
    'BUNRI VICTORY': 1855337874,
    'マインクラフトコース': 155329468,
    'ゲームクリエイターズコース': 726702925,
    'そろばん教室': 604512165,
    '美文字キッズ教室': 1719168506,
    '習字の筆っこ': 1765773110,
    '算数・国語・英語教室': 1850703280,
    '100万人の速読': 404729677,
    '思考力教材': 528322018,
    '幼児教育・右脳開発教材': 1294202822,
    'スマイル将棋': 788084947,
    '全国学力向上テスト': 2039531315,
    '100万人の速読（単独）': 471332232,
    '協会入会': 304176318,
  };
  return sheetGidCache;
}

async function getSheetData(sheetName) {
  // GAS Web App経由でリアルタイムデータを取得（キャッシュなし）
  if (GAS_WEBAPP_URL) {
    try {
      const data = await postToWebApp({ action: 'read', sheet: sheetName });
      const parsed = JSON.parse(data);
      if (parsed.status === 'ok' && parsed.data) {
        return parsed.data;
      }
    } catch (e) {
      console.log('  [Web App読取失敗] ' + e.message + ' → CSVフォールバック');
    }
  }

  // フォールバック: CSVエクスポート
  const gids = await getSheetGids();
  const gid = gids[sheetName] !== undefined ? gids[sheetName] : 0;
  const url = `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/export?format=csv&gid=${gid}`;

  return new Promise((resolve, reject) => {
    function fetchUrl(targetUrl, redirectCount) {
      if (redirectCount > 5) { reject(new Error('リダイレクト過多')); return; }
      const mod = targetUrl.startsWith('https') ? https : http;
      mod.get(targetUrl, res => {
        if (res.statusCode === 302 || res.statusCode === 307) {
          fetchUrl(res.headers.location, redirectCount + 1);
        } else if (res.statusCode === 200) {
          let data = '';
          res.on('data', c => data += c);
          res.on('end', () => resolve(parseCSV(data)));
        } else {
          let data = '';
          res.on('data', c => data += c);
          res.on('end', () => reject(new Error('HTTP ' + res.statusCode + ': ' + data.substring(0, 200))));
        }
      }).on('error', reject);
    }
    fetchUrl(url, 0);
  });
}

function postToWebApp(payload) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify(payload);
    const u = new URL(GAS_WEBAPP_URL);

    const req = https.request({
      hostname: u.hostname,
      path: u.pathname + u.search,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body),
      },
    }, res => {
      if (res.statusCode === 302 || res.statusCode === 301) {
        // GAS Web AppのリダイレクトはGETでフォロー
        const redirectUrl = res.headers.location;
        function followRedirect(url, count) {
          if (count > 5) { reject(new Error('リダイレクト過多')); return; }
          const ru = new URL(url);
          https.get(url, rres => {
            if (rres.statusCode === 302 || rres.statusCode === 301) {
              followRedirect(rres.headers.location, count + 1);
              return;
            }
            let data = '';
            rres.on('data', c => data += c);
            rres.on('end', () => resolve(data));
          }).on('error', reject);
        }
        followRedirect(redirectUrl, 0);
        return;
      }
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => resolve(data));
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

function parseCSV(csvText) {
  return csvText.split('\n').map(line => {
    const cells = [];
    let current = '';
    let inQuote = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (c === '"') { inQuote = !inQuote; }
      else if (c === ',' && !inQuote) { cells.push(current); current = ''; }
      else { current += c; }
    }
    cells.push(current.replace(/\r$/, ''));
    return cells;
  }).filter(row => row.some(cell => cell));
}

async function updateSheetCell(sheetName, cell, value) {
  // Sheets APIが使えないため、Apps Script Web App経由で更新
  // フォールバック: ログに記録のみ
  console.log(`  [シート更新] ${sheetName}!${cell} = "${value}"`);

  // GAS Web App URLが設定されている場合はそちらを使用
  if (GAS_WEBAPP_URL) {
    try {
      await postToWebApp({ action: 'update', sheet: sheetName, cell, value });
    } catch (e) {
      console.log('  [シート更新失敗] ' + e.message);
    }
  }
}

// GAS Web App URL
let GAS_WEBAPP_URL = 'https://script.google.com/macros/s/AKfycbxWEmxgFWOFlkIreNXFKWIGpAXeLIcpyDDTPbv3BrUWwlIY0zNtpYZDSQ7fq8VVhKxI/exec';

// ========== Telegram API ==========
function telegramAPI(method, params) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(params);
    const options = {
      hostname: 'api.telegram.org',
      path: `/bot${TELEGRAM_TOKEN}/${method}`,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    };
    const req = https.request(options, res => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => resolve(JSON.parse(Buffer.concat(chunks).toString())));
    });
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

async function sendTelegram(text, replyMarkup) {
  const params = {
    chat_id: TELEGRAM_CHAT_ID,
    text,
    parse_mode: 'HTML',
  };
  if (replyMarkup) params.reply_markup = replyMarkup;
  return telegramAPI('sendMessage', params);
}

async function pollTelegramUpdates() {
  const res = await telegramAPI('getUpdates', {
    offset: telegramOffset,
    timeout: 1,
  });
  if (res.ok && res.result.length > 0) {
    for (const update of res.result) {
      telegramOffset = update.update_id + 1;
      if (update.callback_query) {
        const data = update.callback_query.data;
        handleTelegramCallback(data, update.callback_query);
      }
    }
  }
}

async function handleTelegramCallback(data, query) {
  // data形式: "approve_ROWNUM" or "reject_ROWNUM"
  const [action, rowNum] = data.split('_');
  const pending = pendingApprovals.get(rowNum);

  if (!pending) {
    await telegramAPI('answerCallbackQuery', {
      callback_query_id: query.id,
      text: '既に処理済みです',
    });
    return;
  }

  if (action === 'link') {
    // 紐づけ: link_ROWNUM_EXISTINGROW
    const parts = data.split('_');
    const newRowNum = parts[1];
    const existingRow = parts[2];
    const pendingData = pendingApprovals.get(newRowNum);

    if (!pendingData) {
      await telegramAPI('answerCallbackQuery', {
        callback_query_id: query.id,
        text: '既に処理済みです',
      });
      return;
    }

    await telegramAPI('answerCallbackQuery', {
      callback_query_id: query.id,
      text: `行${existingRow}に紐づけます`,
    });
    pendingApprovals.delete(newRowNum);

    // スプレッドシートの紐づけ処理
    await updateSheetCell(SHEET_RAKURAKU, `A${newRowNum}`, `紐づけ済み（行${existingRow}）`);

    // 全件一覧の既存行にコンテンツ申込情報を追記
    const candidate = (pendingData.candidates || []).find(c => String(c.row) === existingRow);
    const existingName = candidate ? candidate.existingName : '行' + existingRow;

    await sendTelegram(
      `🔗 <b>紐づけ完了</b>\n\n` +
      `新規: ${pendingData.data.jukuName}\n` +
      `↓ 紐づけ先\n` +
      `既存: ${existingName}（全件一覧 行${existingRow}）\n\n` +
      `※既存データにコンテンツ申込情報を反映してください。\n` +
      `※らくらくへの新規登録はスキップしました。`
    );
    return;
  } else if (action === 'approve') {
    await telegramAPI('answerCallbackQuery', {
      callback_query_id: query.id,
      text: '承認しました。登録を開始します。',
    });
    pendingApprovals.delete(rowNum);
    pendingApprovals.delete('retry_' + rowNum);
    await processRegistration(pending.data, pending.rowNum, pending.truncated);
  } else if (action === 'retry') {
    await telegramAPI('answerCallbackQuery', {
      callback_query_id: query.id,
      text: '再実行します。',
    });
    const retryKey = 'retry_' + rowNum;
    const retryPending = pendingApprovals.get(retryKey) || pending;
    pendingApprovals.delete(rowNum);
    pendingApprovals.delete(retryKey);
    if (retryPending) {
      await sendTelegram(`🔄 ${retryPending.data.jukuName} の登録を再実行します...`);
      await processRegistration(retryPending.data, retryPending.rowNum, retryPending.truncated);
    }
  } else if (action === 'reject') {
    await telegramAPI('answerCallbackQuery', {
      callback_query_id: query.id,
      text: '却下しました。',
    });
    pendingApprovals.delete(rowNum);
    pendingApprovals.delete('retry_' + rowNum);
    await updateSheetCell(SHEET_RAKURAKU, `A${rowNum}`, '却下');
    await sendTelegram(`❌ ${pending.data.jukuName} の登録を却下しました。`);
  }
}

// ========== 既存データ照合 ==========
async function checkDuplicate(data) {
  const allData = await getSheetData(SHEET_ALL);
  if (allData.length <= 1) return { found: false, matches: [] };

  const headers = allData[0];
  const matches = [];

  // 照合対象フィールド（全件一覧のヘッダーに対応する列インデックス）
  const jukuNameCol = headers.indexOf('塾名');
  const jukuKanaCol = headers.indexOf('塾名（ヨミ）');
  const telCol = headers.indexOf('法人電話');
  const emailCol = headers.indexOf('窓口メール');
  const corpEmailCol = headers.indexOf('法人メール');
  const statusCol = headers.indexOf('処理ステータス');

  for (let i = 1; i < allData.length; i++) {
    const row = allData[i];
    const rowMatches = [];

    // 塾名の部分一致
    if (data.jukuName && jukuNameCol >= 0) {
      const existingName = (row[jukuNameCol] || '').trim();
      if (existingName && (
        existingName.includes(data.jukuName) ||
        data.jukuName.includes(existingName) ||
        levenshteinSimilarity(existingName, data.jukuName) > 0.6
      )) {
        rowMatches.push({ field: '塾名', existing: existingName, new: data.jukuName });
      }
    }

    // 塾名（ヨミ）の部分一致
    if (data.jukuNameKana && jukuKanaCol >= 0) {
      const existingKana = (row[jukuKanaCol] || '').trim();
      if (existingKana && (
        existingKana.includes(data.jukuNameKana) ||
        data.jukuNameKana.includes(existingKana)
      )) {
        rowMatches.push({ field: '塾名（ヨミ）', existing: existingKana, new: data.jukuNameKana });
      }
    }

    // 電話番号の一致（ハイフン除去して比較）
    if (data.tel && telCol >= 0) {
      const existingTel = (row[telCol] || '').replace(/[-\s]/g, '');
      const newTel = data.tel.replace(/[-\s]/g, '');
      if (existingTel && newTel && existingTel === newTel) {
        rowMatches.push({ field: '電話番号', existing: row[telCol], new: data.tel });
      }
    }

    // メールアドレスの一致
    if (data.contactEmail && emailCol >= 0) {
      const existingEmail = (row[emailCol] || '').trim().toLowerCase();
      const newEmail = data.contactEmail.trim().toLowerCase();
      if (existingEmail && newEmail && existingEmail === newEmail) {
        rowMatches.push({ field: 'メール（窓口）', existing: row[emailCol], new: data.contactEmail });
      }
    }

    if (data.corpEmail && corpEmailCol >= 0) {
      const existingCorpEmail = (row[corpEmailCol] || '').trim().toLowerCase();
      const newCorpEmail = data.corpEmail.trim().toLowerCase();
      if (existingCorpEmail && newCorpEmail && existingCorpEmail === newCorpEmail) {
        rowMatches.push({ field: 'メール（法人）', existing: row[corpEmailCol], new: data.corpEmail });
      }
    }

    if (rowMatches.length > 0) {
      matches.push({
        row: i + 1,
        existingName: row[jukuNameCol] || '(不明)',
        existingTel: row[telCol] || '',
        status: statusCol >= 0 ? (row[statusCol] || '') : '',
        matchedFields: rowMatches,
      });
    }
  }

  return { found: matches.length > 0, matches };
}

/**
 * レーベンシュタイン類似度（0-1、1が完全一致）
 */
function levenshteinSimilarity(a, b) {
  if (!a || !b) return 0;
  if (a === b) return 1;
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;

  const matrix = [];
  for (let i = 0; i <= a.length; i++) {
    matrix[i] = [i];
    for (let j = 1; j <= b.length; j++) {
      if (i === 0) { matrix[i][j] = j; continue; }
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
  }
  return 1 - matrix[a.length][b.length] / maxLen;
}

// ========== 文字数チェック ==========
function checkFieldLimits(formData) {
  const issues = [];
  const truncated = {};

  for (const [fieldName, limit] of Object.entries(FIELD_LIMITS)) {
    const value = formData[fieldName] || '';
    if (value.length > limit) {
      const shortened = value.substring(0, limit);
      issues.push({
        field: fieldName,
        original: value,
        limit,
        shortened,
      });
      truncated[fieldName] = shortened;
    }
  }

  return { issues, truncated };
}

// ========== CSV/ZIP生成 ==========
function toStudentCode(familyCode) {
  const n = parseInt(familyCode);
  return String(Math.floor(n / 100000) * 10000 + n % 10000);
}

function generateCSV(data, familyCode) {
  const studentCode = toStudentCode(familyCode);
  const password = studentCode.slice(-4);

  // テンプレートヘッダーを使用
  const templatePath = path.resolve(__dirname, 'template_header.csv');
  const template = fs.readFileSync(templatePath);
  const nlPos = template.indexOf(0x0A);
  const header = template.slice(0, nlPos + 1); // CRLFまで

  const memberType = (data.applicationType === 'お申込') ? 'WEB' : 'TEL';
  const today = new Date();
  const entryDate = `${today.getFullYear()}/${today.getMonth() + 1}/${today.getDate()}`;

  const row = [
    familyCode, studentCode,
    data.jukuNameKana || '', data.jukuName || '',
    '', data.gender || '男',
    data.representativeName || '', data.invoiceNameKana || '',
    data.representativeNameKana || '', '',
    '小', '1', '2000/1/1', '', '',
    data.skyTantou || '', data.invoiceName || '', data.agent || '',
    data.postalCode || '', data.address || '',
    data.tel || '', data.fax || '',
    data.emergencyTel || '', data.contactEmail || '',
    data.corpEmail || '', '',
    password, '',
    memberType, '', entryDate, '生徒'
  ].join(',');

  // Shift_JISでデータ行を作成
  const tmpDataPath = path.resolve(__dirname, 'tmp_csv_data.txt');
  fs.writeFileSync(tmpDataPath, row, 'utf8');
  const { execSync } = require('child_process');
  execSync(`powershell -Command "Get-Content '${tmpDataPath}' -Encoding UTF8 | Out-File -Encoding Default -NoNewline '${tmpDataPath}.sjis'"`, { stdio: 'pipe' });
  const dataBytes = fs.readFileSync(tmpDataPath + '.sjis');
  const crlf = Buffer.from([0x0D, 0x0A]);

  const csv = Buffer.concat([header, dataBytes, crlf]);

  // ユーザー基本情報.csvとして保存
  const csvPath = path.resolve(__dirname, 'ユーザー基本情報.csv');
  fs.writeFileSync(csvPath, csv);

  // ZIP化
  const zipPath = path.resolve(__dirname, 'rakuraku_upload.zip');
  try { fs.unlinkSync(zipPath); } catch (e) {}
  execSync(`powershell -Command "Compress-Archive -Path '${csvPath}' -DestinationPath '${zipPath}' -Force"`, { stdio: 'pipe' });

  // 一時ファイル削除
  try { fs.unlinkSync(tmpDataPath); fs.unlinkSync(tmpDataPath + '.sjis'); fs.unlinkSync(csvPath); } catch (e) {}

  return { zipPath, studentCode, password, memberType, entryDate };
}

// ========== らくらくアップロード ==========
async function uploadToRakuraku(zipPath) {
  const browser = await puppeteer.launch({
    headless: true,
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  });

  const page = await browser.newPage();

  try {
    // ログイン
    await page.goto(RAKURAKU_LOGIN, { waitUntil: 'networkidle2', timeout: 30000 });
    await page.type('input[type="text"]', RAKURAKU_ID);
    await page.type('input[type="password"]', RAKURAKU_PW);
    await page.click('input[type="image"], input[type="submit"]');
    await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 30000 });

    // ダイアログ自動承認
    page.on('dialog', async dialog => await dialog.accept());

    // アップロードページへ
    await page.goto(RAKURAKU_UPLOAD_URL, { waitUntil: 'networkidle2', timeout: 30000 });
    await wait(2000);

    // ファイル選択
    const fileInput = await page.$('input[type="file"][name="idfile"]');
    await fileInput.uploadFile(zipPath);
    await wait(1000);

    // アップロード
    await Promise.all([
      page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 30000 }).catch(() => {}),
      page.evaluate(() => __doPostBack('btnConfirm', '')),
    ]);
    await wait(5000);

    // 結果確認
    const resultText = await page.evaluate(() => document.body.innerText);
    const success = resultText.includes('件登録しました');

    await browser.close();
    return { success, result: resultText.substring(0, 300) };
  } catch (err) {
    await browser.close();
    return { success: false, result: 'エラー: ' + err.message };
  }
}

// ========== 最大家族コード取得 ==========
async function getMaxFamilyCode() {
  const data = await getSheetData(SHEET_ALL);
  // ヘッダーを除く全行からタイムスタンプの数を数える
  // らくらく登録用シートから最後の家族コードを取得
  const rakuData = await getSheetData(SHEET_RAKURAKU);
  let maxCode = 103523; // 基準値
  for (const row of rakuData) {
    if (row[0]) {
      const code = parseInt(row[0]);
      if (code > maxCode) maxCode = code;
    }
  }
  return maxCode;
}

// ========== 登録処理（リトライ・エラー対処付き） ==========
const MAX_RETRY = 3;
const RETRY_WAIT = 10000; // 10秒

async function processRegistration(data, rowNum, truncatedFields, retryCount) {
  retryCount = retryCount || 0;

  try {
    await sendTelegram(`⏳ ${data.jukuName} のらくらく登録を開始します...` + (retryCount > 0 ? `（リトライ ${retryCount}/${MAX_RETRY}）` : ''));
    await updateSheetCell(SHEET_RAKURAKU, `A${rowNum}`, '登録中');

    // 文字数超過があれば短縮版を適用
    if (truncatedFields) {
      for (const [field, value] of Object.entries(truncatedFields)) {
        data[field] = value;
      }
    }

    // 家族コード採番
    const maxCode = await getMaxFamilyCode();
    const familyCode = String(maxCode + 1);
    const studentCode = toStudentCode(familyCode);

    // CSV/ZIP生成
    let csvResult;
    try {
      csvResult = generateCSV(data, familyCode);
    } catch (csvErr) {
      // CSV生成エラー → 修正依頼
      await updateSheetCell(SHEET_RAKURAKU, `A${rowNum}`, 'CSV生成エラー');
      pendingApprovals.set('retry_' + rowNum, { data, rowNum, truncated: truncatedFields });
      await sendTelegram(
        `❌ <b>CSV生成エラー</b>\n\n` +
        `塾名: ${data.jukuName}\n` +
        `エラー: ${csvErr.message}\n\n` +
        `データを修正してから再実行してください。`,
        {
          inline_keyboard: [[
            { text: '🔄 再実行', callback_data: `retry_${rowNum}` },
            { text: '❌ 中止', callback_data: `reject_${rowNum}` },
          ]]
        }
      );
      return;
    }

    const { zipPath, password, memberType, entryDate } = csvResult;

    // らくらくアップロード
    const result = await uploadToRakuraku(zipPath);

    if (result.success) {
      // === 登録成功 ===
      await updateSheetCell(SHEET_RAKURAKU, `A${rowNum}`, '登録完了');
      await updateSheetCell(SHEET_RAKURAKU, `C${rowNum}`, familyCode);

      await sendTelegram(
        `✅ <b>らくらく登録完了</b>\n\n` +
        `塾名: ${data.jukuName}\n` +
        `家族コード: ${familyCode}\n` +
        `生徒コード: ${studentCode}\n` +
        `パスワード: ${password}\n` +
        `会員種別: ${memberType}\n` +
        `入会日: ${entryDate}`
      );

    } else if (result.result.includes('既に登録') || result.result.includes('重複')) {
      // === 家族コード重複 → 次の番号でリトライ ===
      console.log('  家族コード重複検出、次の番号でリトライ...');
      if (retryCount < MAX_RETRY) {
        await wait(RETRY_WAIT);
        await processRegistration(data, rowNum, truncatedFields, retryCount + 1);
      } else {
        await updateSheetCell(SHEET_RAKURAKU, `A${rowNum}`, '重複エラー');
        pendingApprovals.set('retry_' + rowNum, { data, rowNum, truncated: truncatedFields });
        await sendTelegram(
          `❌ <b>家族コード重複</b>\n\n` +
          `塾名: ${data.jukuName}\n` +
          `${MAX_RETRY}回リトライしましたが解決しませんでした。\n` +
          `手動で家族コードを確認してください。`,
          {
            inline_keyboard: [[
              { text: '🔄 再実行', callback_data: `retry_${rowNum}` },
              { text: '❌ 中止', callback_data: `reject_${rowNum}` },
            ]]
          }
        );
      }

    } else {
      // === その他のアップロード失敗 ===
      if (retryCount < MAX_RETRY) {
        // ネットワークエラー等 → 自動リトライ
        console.log(`  アップロード失敗、${RETRY_WAIT/1000}秒後にリトライ (${retryCount + 1}/${MAX_RETRY})...`);
        await updateSheetCell(SHEET_RAKURAKU, `A${rowNum}`, `リトライ中(${retryCount + 1}/${MAX_RETRY})`);
        await wait(RETRY_WAIT);
        await processRegistration(data, rowNum, truncatedFields, retryCount + 1);
      } else {
        // リトライ上限 → Telegramで手動対応依頼
        await updateSheetCell(SHEET_RAKURAKU, `A${rowNum}`, '登録失敗');
        pendingApprovals.set('retry_' + rowNum, { data, rowNum, truncated: truncatedFields });
        await sendTelegram(
          `❌ <b>らくらく登録失敗</b>\n\n` +
          `塾名: ${data.jukuName}\n` +
          `結果: ${result.result}\n\n` +
          `${MAX_RETRY}回リトライしましたが失敗しました。`,
          {
            inline_keyboard: [[
              { text: '🔄 再実行', callback_data: `retry_${rowNum}` },
              { text: '❌ 中止', callback_data: `reject_${rowNum}` },
            ]]
          }
        );
      }
    }

  } catch (err) {
    // === スクリプトエラー ===
    const isNetworkError = err.message.includes('net::') || err.message.includes('timeout') ||
                           err.message.includes('ECONNREFUSED') || err.message.includes('ETIMEDOUT');

    if (isNetworkError && retryCount < MAX_RETRY) {
      // ネットワークエラー → 自動リトライ
      console.log(`  ネットワークエラー、${RETRY_WAIT/1000}秒後にリトライ (${retryCount + 1}/${MAX_RETRY})...`);
      await updateSheetCell(SHEET_RAKURAKU, `A${rowNum}`, `リトライ中(${retryCount + 1}/${MAX_RETRY})`);
      await wait(RETRY_WAIT);
      await processRegistration(data, rowNum, truncatedFields, retryCount + 1);

    } else if (err.message.includes('ログイン') || err.message.includes('login') || err.message.includes('認証')) {
      // ログイン失敗 → 緊急通知
      await updateSheetCell(SHEET_RAKURAKU, `A${rowNum}`, 'ログイン失敗');
      await sendTelegram(
        `🚨 <b>緊急: らくらくログイン失敗</b>\n\n` +
        `塾名: ${data.jukuName}\n` +
        `エラー: ${err.message}\n\n` +
        `らくらくのID/パスワードが変更された可能性があります。\n` +
        `確認して webhook_server.js の RAKURAKU_ID/PW を更新してください。`,
        {
          inline_keyboard: [[
            { text: '🔄 再実行', callback_data: `retry_${rowNum}` },
          ]]
        }
      );

    } else {
      // その他のエラー
      await updateSheetCell(SHEET_RAKURAKU, `A${rowNum}`, '登録エラー');
      pendingApprovals.set('retry_' + rowNum, { data, rowNum, truncated: truncatedFields });
      await sendTelegram(
        `❌ <b>登録エラー</b>\n\n` +
        `塾名: ${data.jukuName}\n` +
        `エラー: ${err.message}\n\n` +
        `対処後に再実行できます。`,
        {
          inline_keyboard: [[
            { text: '🔄 再実行', callback_data: `retry_${rowNum}` },
            { text: '❌ 中止', callback_data: `reject_${rowNum}` },
          ]]
        }
      );
    }
  }
}

// ========== Webhook処理 ==========
async function handleWebhook(body) {
  console.log('Webhook受信:', JSON.stringify(body).substring(0, 200));

  // スプレッドシートから「要登録」のデータを取得
  const rows = await getSheetData(SHEET_RAKURAKU);
  if (rows.length <= 1) return; // ヘッダーのみ

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const status = row[0] || '';
    if (status !== '要登録') continue;

    const rowNum = i + 1;
    const data = {
      jukuName: row[3] || '',
      jukuNameKana: row[2] || '',
      gender: row[4] || '男',
      representativeName: row[5] || '',
      invoiceNameKana: row[6] || '',
      representativeNameKana: row[7] || '',
      skyTantou: row[11] || '',
      invoiceName: row[12] || '',
      agent: row[13] || '',
      postalCode: row[14] || '',
      address: row[15] || '',
      tel: row[16] || '',
      fax: row[17] || '',
      emergencyTel: row[18] || '',
      contactEmail: row[19] || '',
      corpEmail: row[20] || '',
      applicationType: row[21] || 'WEB',
    };

    // ===== Step 1: 既存データ照合 =====
    console.log('  既存データ照合中...');
    const dupResult = await checkDuplicate(data);

    if (dupResult.found) {
      // 類似データあり → Telegram通知して候補から選択
      let msg = `🔍 <b>類似データ検出: ${data.jukuName}</b>\n\n`;
      msg += `以下の既存データと一致する可能性があります。\n`;
      msg += `紐づける既存データを選択するか、新規登録してください。\n\n`;

      const candidates = dupResult.matches.slice(0, 5);
      for (let c = 0; c < candidates.length; c++) {
        const match = candidates[c];
        msg += `<b>【${c + 1}】${match.existingName}</b>`;
        if (match.existingTel) msg += ` TEL:${match.existingTel}`;
        if (match.status) msg += ` [${match.status}]`;
        msg += `\n`;
        for (const f of match.matchedFields) {
          msg += `  ・${f.field}: 既存「${f.existing}」≒ 新規「${f.new}」\n`;
        }
        msg += `\n`;
      }

      if (dupResult.matches.length > 5) {
        msg += `...他 ${dupResult.matches.length - 5} 件\n`;
      }

      await updateSheetCell(SHEET_RAKURAKU, `A${rowNum}`, '重複確認待ち');
      pendingApprovals.set(String(rowNum), { data, rowNum, truncated: null, candidates });

      // 各候補の紐づけボタン + 新規登録 + 中止
      const buttons = candidates.map((match, idx) => ([{
        text: `🔗 【${idx + 1}】${match.existingName.substring(0, 15)}に紐づけ`,
        callback_data: `link_${rowNum}_${match.row}`,
      }]));
      buttons.push([
        { text: '🆕 新規登録する', callback_data: `approve_${rowNum}` },
        { text: '❌ 登録しない', callback_data: `reject_${rowNum}` },
      ]);

      await sendTelegram(msg, { inline_keyboard: buttons });
      return; // 承認待ち
    }

    // ===== Step 2: 文字数チェック =====
    const formDataForCheck = {
      '塾名': data.jukuName,
      '塾名（ヨミ）': data.jukuNameKana,
      '代表者名': data.representativeName,
      '代表者名（ヨミ）': data.representativeNameKana,
      '請求書宛名（会社名）': data.invoiceName,
      '請求書宛名（ヨミ）': data.invoiceNameKana,
      '本社所在地 住所': data.address,
      '法人 電話番号': data.tel,
      '窓口ご担当者 メールアドレス': data.contactEmail,
      '法人 メールアドレス': data.corpEmail,
    };

    const { issues, truncated } = checkFieldLimits(formDataForCheck);

    if (issues.length > 0) {
      // 文字数超過あり → Telegram確認
      let msg = `⚠️ <b>文字数超過: ${data.jukuName}</b>\n\n`;
      msg += `以下の項目が文字数制限を超えています。短縮して登録しますか？\n\n`;
      for (const issue of issues) {
        msg += `<b>${issue.field}</b> (${issue.limit}文字制限)\n`;
        msg += `元: ${issue.original}\n`;
        msg += `短縮: ${issue.shortened}\n\n`;
      }

      await updateSheetCell(SHEET_RAKURAKU, `A${rowNum}`, '承認待ち');
      pendingApprovals.set(String(rowNum), { data, rowNum, truncated });

      await sendTelegram(msg, {
        inline_keyboard: [
          [
            { text: '✅ 承認（短縮して登録）', callback_data: `approve_${rowNum}` },
            { text: '❌ 却下', callback_data: `reject_${rowNum}` },
          ]
        ]
      });
    } else {
      // ===== Step 3: 問題なし → 登録実行 =====
      await processRegistration(data, rowNum, null);
    }
  }
}

// ========== メイン ==========
async function main() {
  console.log('=== 名大SKY らくらく自動登録サーバー ===');
  console.log('');

  // Telegram接続テスト
  const me = await telegramAPI('getMe', {});
  if (me.ok) {
    console.log('Telegram Bot: @' + me.result.username);
  } else {
    console.error('Telegram接続失敗');
    process.exit(1);
  }

  console.log('スプレッドシートID: ' + SPREADSHEET_ID);
  console.log('ポーリング間隔: 30秒');
  console.log('');

  await sendTelegram('🟢 らくらく自動登録サーバーが起動しました。\nスプレッドシートを30秒ごとに監視します。');

  // スプレッドシートポーリング（30秒間隔）
  let processing = false;
  setInterval(async () => {
    if (processing) return;
    processing = true;
    try {
      await checkAndProcess();
    } catch (err) {
      console.error('ポーリングエラー:', err.message);
    }
    processing = false;
  }, 30000);

  // Telegramポーリング（承認/却下ボタン用、3秒間隔）
  setInterval(async () => {
    try {
      await pollTelegramUpdates();
    } catch (err) {
      // silent
    }
  }, 3000);

  // 初回チェック
  await wait(2000);
  try {
    await checkAndProcess();
  } catch (err) {
    console.error('初回チェックエラー:', err.message);
  }

  console.log('監視中... (Ctrl+C で終了)');
}

async function checkAndProcess() {
  const rows = await getSheetData(SHEET_RAKURAKU);
  if (rows.length <= 1) return;

  let found = false;
  for (let i = 1; i < rows.length; i++) {
    const status = rows[i][0] || '';
    if (status === '要登録') {
      found = true;
      console.log('[' + new Date().toLocaleTimeString() + '] 新規エントリ検出: 行' + (i + 1));
      await handleNewEntry(rows[i], i + 1);
    }
  }
  if (!found) {
    process.stdout.write('.');
  }
}

async function handleNewEntry(row, rowNum) {
  const data = {
    jukuName: row[3] || '',
    jukuNameKana: row[2] || '',
    gender: row[4] || '男',
    representativeName: row[5] || '',
    invoiceNameKana: row[6] || '',
    representativeNameKana: row[7] || '',
    skyTantou: row[11] || '',
    invoiceName: row[12] || '',
    agent: row[13] || '',
    postalCode: row[14] || '',
    address: row[15] || '',
    tel: row[16] || '',
    fax: row[17] || '',
    emergencyTel: row[18] || '',
    contactEmail: row[19] || '',
    corpEmail: row[20] || '',
    applicationType: row[21] || 'WEB',
  };

  // 文字数チェック
  const formDataForCheck = {
    '塾名': data.jukuName,
    '塾名（ヨミ）': data.jukuNameKana,
    '代表者名': data.representativeName,
    '代表者名（ヨミ）': data.representativeNameKana,
    '請求書宛名（会社名）': data.invoiceName,
    '請求書宛名（ヨミ）': data.invoiceNameKana,
    '本社所在地 住所': data.address,
    '法人 電話番号': data.tel,
    '窓口ご担当者 メールアドレス': data.contactEmail,
    '法人 メールアドレス': data.corpEmail,
  };

  const { issues, truncated } = checkFieldLimits(formDataForCheck);

  if (issues.length > 0) {
    let msg = `⚠️ <b>文字数超過: ${data.jukuName}</b>\n\n`;
    msg += `以下の項目が文字数制限を超えています。短縮して登録しますか？\n\n`;
    for (const issue of issues) {
      msg += `<b>${issue.field}</b> (${issue.limit}文字制限)\n`;
      msg += `元: ${issue.original}\n`;
      msg += `短縮: ${issue.shortened}\n\n`;
    }

    await updateSheetCell(SHEET_RAKURAKU, `A${rowNum}`, '承認待ち');
    pendingApprovals.set(String(rowNum), { data, rowNum, truncated });

    await sendTelegram(msg, {
      inline_keyboard: [
        [
          { text: '✅ 承認（短縮して登録）', callback_data: `approve_${rowNum}` },
          { text: '❌ 却下', callback_data: `reject_${rowNum}` },
        ]
      ]
    });
  } else {
    await processRegistration(data, rowNum, null);
  }
}

main().catch(err => {
  console.error('起動エラー:', err.message);
  process.exit(1);
});
