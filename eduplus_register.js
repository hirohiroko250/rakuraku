const puppeteer = require('puppeteer');
const https = require('https');
const wait = ms => new Promise(r => setTimeout(r, ms));

const EDUPLUS_URL = 'https://www.eduplus.jp/eduplus/idreg/master/master_login.aspx';
const JUKU_REG_URL = 'https://www.eduplus.jp/eduplus/idreg/master/juku_register.aspx';
const EDUPLUS_ID = 'master1';
const EDUPLUS_PW = 'kanrisha1650';

const TELEGRAM_TOKEN = '8747647853:AAGdZh8StRFPie6Q9fUsLCecojSCqhMgpho';
const TELEGRAM_CHAT_ID = '-5016632212';

// パック別料金（月額・税別）
const PACK_PRICES = {
  'フルパック': 15800,
  '小学生パック': 2980,
  '高校受験パック': 2980,
  '高校生パック': 2980,
  '英検対策パック': 2980,
  '講習パック': 2980,
};

// パック組み合わせ → eduplusパッケージID マッピング
const PACKAGE_MAP = {
  'フルパック': '2',
  '小学生パック': '5',
  '高校受験パック': '10',
  '高校生パック': '4',
  '英検対策パック': '3',
  '講習パック': '16',
  // 複合パック
  '英検対策パック,小学生パック': '8',
  '小学生パック,英検対策パック': '8',
  '小学生パック,高校生パック': '9',
  '高校生パック,小学生パック': '9',
  '高校受験パック,高校生パック': '11',
  '高校生パック,高校受験パック': '11',
  '高校生パック,英検対策パック': '20',
  '英検対策パック,高校生パック': '20',
  '高校受験パック,英検対策パック': '21',
  '英検対策パック,高校受験パック': '21',
  '高校受験パック,小学生パック': '18',
  '小学生パック,高校受験パック': '18',
  '高校受験パック,英検対策パック,小学生パック': '22',
  '小学生パック,高校生パック,英検対策パック': '23',
  '高校受験パック,高校生パック,小学生パック': '15',
  '高校生パック,高校受験パック,英検対策パック': '19',
};

let telegramOffset = 0;

/**
 * 家族コード6桁をそのままeduplus IDとして使用
 */
function generateEduplusId(familyCode) {
  return familyCode;
}

/**
 * 基本料金を計算
 */
function calculateBaseCost(packs) {
  const hasFullPack = packs.some(p => p.includes('フルパック'));
  if (hasFullPack) return null; // フルパックは割引がありうるためTelegram確認
  let total = 0;
  for (const pack of packs) {
    const key = pack.replace(' ★おススメ', '');
    total += PACK_PRICES[key] || 0;
  }
  return total;
}

/**
 * パック組み合わせからeduplusパッケージIDを特定
 */
function getPackageId(packs) {
  const cleanPacks = packs.map(p => p.replace(' ★おススメ', '')).sort();
  // 完全一致を探す
  const key = cleanPacks.join(',');
  if (PACKAGE_MAP[key]) return PACKAGE_MAP[key];
  // 単一パック
  if (cleanPacks.length === 1 && PACKAGE_MAP[cleanPacks[0]]) return PACKAGE_MAP[cleanPacks[0]];
  // フルパック含む場合はフルパック
  if (cleanPacks.includes('フルパック')) return '2';
  // 見つからない場合はnull
  return null;
}

async function sendTelegram(text, replyMarkup) {
  const params = { chat_id: TELEGRAM_CHAT_ID, text, parse_mode: 'HTML' };
  if (replyMarkup) params.reply_markup = replyMarkup;
  return new Promise((resolve, reject) => {
    const body = JSON.stringify(params);
    const req = https.request({
      hostname: 'api.telegram.org',
      path: '/bot' + TELEGRAM_TOKEN + '/sendMessage',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    }, res => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => resolve(JSON.parse(data)));
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

async function waitForTelegramReply(promptMsg) {
  console.log('Telegramの返信を待機中...');
  // 現在のoffsetを取得
  const updates = await telegramAPI('getUpdates', { offset: telegramOffset, timeout: 1 });
  if (updates.ok) {
    for (const u of updates.result) telegramOffset = u.update_id + 1;
  }

  // メッセージ送信
  await sendTelegram(promptMsg);

  // 返信を待機（最大5分）
  const timeout = Date.now() + 300000;
  while (Date.now() < timeout) {
    const res = await telegramAPI('getUpdates', { offset: telegramOffset, timeout: 5 });
    if (res.ok && res.result.length > 0) {
      for (const u of res.result) {
        telegramOffset = u.update_id + 1;
        if (u.message && u.message.text) {
          return u.message.text.trim();
        }
        if (u.callback_query) {
          await telegramAPI('answerCallbackQuery', { callback_query_id: u.callback_query.id });
          return u.callback_query.data;
        }
      }
    }
    await wait(2000);
  }
  return null;
}

function telegramAPI(method, params) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify(params);
    const req = https.request({
      hostname: 'api.telegram.org',
      path: '/bot' + TELEGRAM_TOKEN + '/' + method,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    }, res => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => resolve(JSON.parse(data)));
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

async function registerEduplus(data) {
  const eduplusId = generateEduplusId(data.familyCode);
  const packs = data.packs || [data.pack];
  const cleanPacks = packs.map(p => p.replace(' ★おススメ', ''));
  const packageId = getPackageId(packs);

  // 基本料金計算
  let baseCost = calculateBaseCost(packs);
  const hasFullPack = packs.some(p => p.includes('フルパック'));

  if (hasFullPack) {
    // フルパック含む → Telegram確認
    const defaultCost = PACK_PRICES['フルパック'];
    const packsText = cleanPacks.join(', ');
    const reply = await waitForTelegramReply(
      `💰 <b>eduplus基本料金の確認</b>\n\n` +
      `塾名: ${data.jukuName}\n` +
      `選択パック: ${packsText}\n` +
      `デフォルト料金: ${defaultCost}円/月\n\n` +
      `フルパックに割引を適用しますか？\n` +
      `適用する金額を数字で返信してください。\n` +
      `（デフォルトのままなら「${defaultCost}」と返信）`
    );

    if (reply) {
      const num = parseInt(reply);
      if (!isNaN(num) && num > 0) {
        baseCost = num;
        console.log('Telegram返信: 基本料金 = ' + baseCost + '円');
      } else {
        baseCost = defaultCost;
        console.log('数値でない返信。デフォルト料金適用: ' + baseCost + '円');
      }
    } else {
      baseCost = defaultCost;
      console.log('タイムアウト。デフォルト料金適用: ' + baseCost + '円');
    }
  }

  console.log('\n=== eduplus登録実行 ===');
  console.log('塾ID: ' + eduplusId);
  console.log('塾名: ' + data.jukuName);
  console.log('パック: ' + cleanPacks.join(', '));
  console.log('パッケージID: ' + packageId);
  console.log('基本料金: ' + baseCost + '円/月');

  const browser = await puppeteer.launch({
    headless: false,
    defaultViewport: null,
    args: ['--start-maximized', '--new-window'],
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  });

  const page = await browser.newPage();
  page.on('dialog', async dialog => {
    console.log('ダイアログ: ' + dialog.message());
    await dialog.accept();
  });

  // ログイン
  await page.goto(EDUPLUS_URL, { waitUntil: 'networkidle2', timeout: 30000 });
  await wait(2000);
  await page.type('#ms_index', EDUPLUS_ID);
  await page.type('#ms_pass', EDUPLUS_PW);
  await page.click('#bms_login');
  await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 30000 }).catch(() => {});
  await wait(2000);

  // 登録画面
  await page.goto(JUKU_REG_URL, { waitUntil: 'networkidle2', timeout: 30000 });
  await wait(2000);

  // 入力
  await page.evaluate((id) => { document.querySelector('#jid').value = id; }, eduplusId);
  await page.evaluate((name) => { document.querySelector('#jname').value = name; }, data.jukuName);
  if (packageId) await page.select('#ddlPackageList', packageId);
  await page.evaluate((cost) => { document.querySelector('#jcost').value = cost; }, String(baseCost));
  await page.select('#selEntryType', data.entryType || '0');

  await wait(1000);

  // 登録
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 30000 }).catch(() => {}),
    page.click('#bj_register'),
  ]);
  await wait(3000);

  const resultText = await page.evaluate(() => document.body.innerText);
  const isDuplicate = resultText.includes('重複') || resultText.includes('既に') || resultText.includes('登録済');

  if (isDuplicate) {
    await sendTelegram(
      `⚠️ <b>eduplus 塾ID重複</b>\n\n` +
      `塾名: ${data.jukuName}\n` +
      `試行ID: ${eduplusId}\n` +
      `手動で別のIDを指定してください。`
    );
    await browser.close();
    return { success: false, reason: 'duplicate' };
  }

  await sendTelegram(
    `✅ <b>eduplus 塾登録完了</b>\n\n` +
    `塾名: ${data.jukuName}\n` +
    `塾ID: ${eduplusId}\n` +
    `管理者ID: ${eduplusId}00000\n` +
    `汎用ID: ${eduplusId}10000\n` +
    `パック: ${cleanPacks.join(', ')}\n` +
    `基本料金: ${baseCost}円/月\n` +
    `登録区分: ${data.entryType === '0' ? '契約塾' : '体験塾'}`
  );

  await browser.close();
  return { success: true, eduplusId, baseCost };
}

// テスト実行
async function main() {
  console.log('=== eduplus登録テスト: さくら学習塾 ===\n');

  const result = await registerEduplus({
    familyCode: '103524',
    jukuName: 'さくら学習塾',
    packs: ['フルパック ★おススメ'],
    entryType: '0',
  });

  console.log('\n結果:', JSON.stringify(result));
}

main().catch(err => { console.error('エラー:', err.message); process.exit(1); });

module.exports = { registerEduplus };
