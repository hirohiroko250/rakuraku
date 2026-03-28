const puppeteer = require('puppeteer');
const https = require('https');
const wait = ms => new Promise(r => setTimeout(r, ms));

const EDUPLUS_LOGIN = 'https://www.eduplus.jp/eduplus/idreg/master/master_login.aspx';
const JUKU_REG_URL = 'https://www.eduplus.jp/eduplus/idreg/master/juku_register.aspx';
const APPLY_LIST_URL = 'https://www.eduplus.jp/eduplus/idreg/master/apply_list.aspx';
const EDUPLUS_ID = 'master1';
const EDUPLUS_PW = 'kanrisha1650';

const TELEGRAM_TOKEN = '8747647853:AAGdZh8StRFPie6Q9fUsLCecojSCqhMgpho';
const TELEGRAM_CHAT_ID = '-5016632212';

const PACK_PRICES = {
  'フルパック': 15800,
  '小学生パック': 2980,
  '高校受験パック': 2980,
  '高校生パック': 2980,
  '英検対策パック': 2980,
  '講習パック': 2980,
};

const PACKAGE_MAP = {
  'フルパック': '2', '小学生パック': '5', '高校受験パック': '10',
  '高校生パック': '4', '英検対策パック': '3', '講習パック': '16',
  '英検対策パック,小学生パック': '8', '小学生パック,高校生パック': '9',
  '高校受験パック,高校生パック': '11', '高校生パック,英検対策パック': '20',
  '高校受験パック,英検対策パック': '21', '高校受験パック,小学生パック': '18',
};

let telegramOffset = 0;

async function sendTelegram(text, replyMarkup) {
  const params = { chat_id: TELEGRAM_CHAT_ID, text, parse_mode: 'HTML' };
  if (replyMarkup) params.reply_markup = replyMarkup;
  return new Promise((resolve, reject) => {
    const body = JSON.stringify(params);
    const req = https.request({
      hostname: 'api.telegram.org', path: '/bot' + TELEGRAM_TOKEN + '/sendMessage',
      method: 'POST', headers: { 'Content-Type': 'application/json' },
    }, res => { let d=''; res.on('data',c=>d+=c); res.on('end',()=>resolve(JSON.parse(d))); });
    req.on('error', reject); req.write(body); req.end();
  });
}

function telegramAPI(method, params) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify(params);
    const req = https.request({
      hostname: 'api.telegram.org', path: '/bot' + TELEGRAM_TOKEN + '/' + method,
      method: 'POST', headers: { 'Content-Type': 'application/json' },
    }, res => { let d=''; res.on('data',c=>d+=c); res.on('end',()=>resolve(JSON.parse(d))); });
    req.on('error', reject); req.write(body); req.end();
  });
}

async function waitForTelegramReply(text) {
  const updates = await telegramAPI('getUpdates', { offset: telegramOffset, timeout: 1 });
  if (updates.ok) for (const u of updates.result) telegramOffset = u.update_id + 1;
  await sendTelegram(text);
  console.log('  Telegram返信待機中（5分）...');
  const timeout = Date.now() + 300000;
  while (Date.now() < timeout) {
    const res = await telegramAPI('getUpdates', { offset: telegramOffset, timeout: 5 });
    if (res.ok && res.result.length > 0) {
      for (const u of res.result) {
        telegramOffset = u.update_id + 1;
        if (u.message && u.message.text) return u.message.text.trim();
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

function calculateBaseCost(packs) {
  const hasFullPack = packs.some(p => p.includes('フルパック'));
  if (hasFullPack) return null;
  let total = 0;
  for (const pack of packs) { total += PACK_PRICES[pack.replace(' ★おススメ', '')] || 0; }
  return total;
}

function getPackageId(packs) {
  const clean = packs.map(p => p.replace(' ★おススメ', '')).sort();
  if (PACKAGE_MAP[clean.join(',')]) return PACKAGE_MAP[clean.join(',')];
  if (clean.length === 1 && PACKAGE_MAP[clean[0]]) return PACKAGE_MAP[clean[0]];
  if (clean.includes('フルパック')) return '2';
  return null;
}

/**
 * eduplus 塾登録（ID発行 + 塾情報変更）
 */
async function registerEduplus(data) {
  const eduplusId = data.familyCode;
  const packs = data.packs || [data.pack || 'フルパック'];
  const cleanPacks = packs.map(p => p.replace(' ★おススメ', ''));
  const packageId = getPackageId(packs);
  const entryType = data.formType === 'trial' ? '1' : '0'; // 0=契約, 1=体験

  console.log('=== eduplus 塾登録: ' + data.jukuName + ' ===\n');

  // Step 1: Telegram営業担当確認
  console.log('Step 1: 営業担当者をTelegramで確認...');
  const salesStaff = await waitForTelegramReply(
    `👤 <b>eduplus 営業担当者の確認</b>\n\n` +
    `塾名: ${data.jukuName}\n` +
    `塾ID: ${eduplusId}\n` +
    `パック: ${cleanPacks.join(', ')}\n` +
    `区分: ${entryType === '0' ? '契約塾' : '体験塾'}\n\n` +
    `営業担当者名を返信してください。`
  );
  const salesName = salesStaff || '';
  console.log('  営業担当者: ' + (salesName || '（未指定）'));

  // Step 2: フルパックの場合は金額確認
  let baseCost = calculateBaseCost(packs);
  if (baseCost === null) {
    const costReply = await waitForTelegramReply(
      `💰 <b>eduplus基本料金の確認</b>\n\n` +
      `塾名: ${data.jukuName}\n` +
      `パック: ${cleanPacks.join(', ')}\n` +
      `デフォルト: ${PACK_PRICES['フルパック']}円/月\n\n` +
      `適用する金額を数字で返信してください。`
    );
    baseCost = (costReply && !isNaN(parseInt(costReply))) ? parseInt(costReply) : PACK_PRICES['フルパック'];
  }
  console.log('  基本料金: ' + baseCost + '円/月');

  // Step 3: ブラウザでID発行
  console.log('\nStep 3: ブラウザでID発行...');
  const browser = await puppeteer.launch({
    headless: false, defaultViewport: null,
    args: ['--start-maximized', '--new-window'],
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  });
  const page = await browser.newPage();
  page.on('dialog', async d => { console.log('ダイアログ: ' + d.message()); await d.accept(); });

  // ログイン
  await page.goto(EDUPLUS_LOGIN, { waitUntil: 'networkidle2', timeout: 30000 });
  await wait(2000);
  await page.type('#ms_index', EDUPLUS_ID);
  await page.type('#ms_pass', EDUPLUS_PW);
  await page.click('#bms_login');
  await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 30000 }).catch(() => {});
  await wait(2000);

  // 新規塾登録
  await page.goto(JUKU_REG_URL, { waitUntil: 'networkidle2', timeout: 30000 });
  await wait(2000);

  await page.evaluate((id) => { document.querySelector('#jid').value = id; }, eduplusId);
  await page.evaluate((name) => { document.querySelector('#jname').value = name; }, data.jukuName);
  if (packageId) await page.select('#ddlPackageList', packageId);
  await page.evaluate((cost) => { document.querySelector('#jcost').value = cost; }, String(baseCost));
  await page.select('#selEntryType', entryType);

  await Promise.all([
    page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 30000 }).catch(() => {}),
    page.click('#bj_register'),
  ]);
  await wait(3000);

  const regResult = await page.evaluate(() => document.body.innerText);
  const isDuplicate = regResult.includes('重複') || regResult.includes('既に');
  if (isDuplicate) {
    await sendTelegram(`⚠️ <b>eduplus ID重複</b>\n塾名: ${data.jukuName}\nID: ${eduplusId}`);
    await browser.close();
    return { success: false, reason: 'duplicate' };
  }
  console.log('  ID発行完了');

  // Step 4: 塾情報変更画面で詳細情報を反映
  console.log('\nStep 4: 塾情報変更画面で詳細反映...');
  await page.goto(APPLY_LIST_URL, { waitUntil: 'networkidle2', timeout: 30000 });
  await wait(3000);

  // 塾IDで検索
  await page.evaluate((id) => { document.querySelector('#jid').value = id; }, eduplusId);
  await page.click('[name="search_list"]');
  await wait(3000);

  // 塾名リンクをクリック → ポップアップ
  const [popup] = await Promise.all([
    new Promise(resolve => browser.once('targetcreated', async target => {
      const p = await target.page(); resolve(p);
    })),
    page.evaluate(() => {
      const tds = document.querySelectorAll('td a');
      for (const a of tds) {
        const text = a.textContent.trim();
        if (text.length > 2 && !text.includes('ページ') && !text.includes('削除') && !text.includes('承認')) {
          a.click(); return;
        }
      }
    }),
  ]);
  await wait(3000);

  // 「塾情報変更」ボタンクリック
  await popup.evaluate(() => {
    document.querySelectorAll('a,button,input').forEach(e => {
      if ((e.textContent || e.value || '').includes('塾情報変更')) e.click();
    });
  });

  // 新しいページが開く
  await wait(3000);
  const allPages = await browser.pages();
  const editPage = allPages[allPages.length - 1];
  console.log('  変更画面URL: ' + editPage.url());

  // メールアドレスを@で分割
  const email = data.email || '';
  const emailParts = email.split('@');
  const emailUser = emailParts[0] || '';
  const emailDomain = emailParts[1] || '';

  // 郵便番号のハイフン除去
  const zip = (data.postalCode || '').replace(/-/g, '');

  // 住所を都道府県とそれ以降に分割
  const address = data.address || '';
  const prefMatch = address.match(/^(.+?[都道府県])(.*)$/);
  const pref = prefMatch ? prefMatch[1] : '';
  const addr = prefMatch ? prefMatch[2] : address;

  // フォーム入力
  const fields = {
    'TxtSetName': data.jukuName || '',
    'TxtSetCorporationName': data.corpName || '',
    'TxtSetZipCode': zip,
    'TxtSetAddr': addr,
    'TxtSetContact': data.representative || data.tantou || '',
    'TxtSetTel': data.tel || '',
    'TxtSetFax': data.fax || '',
    'TxtSetMail1': emailUser,
    'TxtSetMail1Domain': emailDomain,
    'TxtHomePageUrl': data.hp || '',
    'TxtSotBasicCost': String(baseCost),
    'txtParentCode': data.familyCode,
    'txtChildCode': String(Math.floor(parseInt(data.familyCode) / 100000) * 10000 + parseInt(data.familyCode) % 10000),
    'txtSalesStaff': salesName,
  };

  for (const [name, value] of Object.entries(fields)) {
    if (!value) continue;
    await editPage.evaluate((n, v) => {
      const el = document.querySelector('[name="' + n + '"]');
      if (el) { el.value = v; el.dispatchEvent(new Event('change', {bubbles:true})); }
    }, name, value);
    console.log('  ' + name + ' = "' + value + '"');
  }

  // 都道府県
  if (pref) {
    await editPage.select('[name="TxtSetPrefe"]', pref);
    console.log('  都道府県 = ' + pref);
  }

  // パッケージ
  if (packageId) {
    await editPage.select('[name="ddlPackageList"]', packageId);
    console.log('  パッケージ = ' + cleanPacks.join(', '));
  }

  await wait(1000);

  // 更新ボタン
  console.log('\n  更新ボタンクリック...');
  await editPage.click('[name="btnUpdate"]');
  await wait(5000);

  console.log('\n=== eduplus 登録・情報反映完了！ ===');
  await sendTelegram(
    `✅ <b>eduplus 塾登録・情報反映完了</b>\n\n` +
    `塾名: ${data.jukuName}\n` +
    `塾ID: ${eduplusId}\n` +
    `管理者ID: ${eduplusId}00000\n` +
    `汎用ID: ${eduplusId}10000\n` +
    `パック: ${cleanPacks.join(', ')}\n` +
    `基本料金: ${baseCost}円/月\n` +
    `区分: ${entryType === '0' ? '契約塾' : '体験塾'}\n` +
    `営業担当: ${salesName || '未設定'}\n` +
    `保護者コード: ${data.familyCode}\n` +
    `生徒コード: ${fields['txtChildCode']}`
  );

  await browser.close();
  return { success: true, eduplusId, baseCost, salesStaff: salesName };
}

// テスト
async function main() {
  const result = await registerEduplus({
    familyCode: '103524',
    jukuName: 'さくら学習塾',
    packs: ['フルパック ★おススメ'],
    email: 'sakura@example.com',
    postalCode: '464-0075',
    address: '愛知県名古屋市千種区内山3-1-1',
    representative: '桜田 一郎',
    tel: '052-733-0001',
    formType: 'contract',
  });
  console.log('\n結果:', JSON.stringify(result));
}

main().catch(err => { console.error('エラー:', err.message); process.exit(1); });
module.exports = { registerEduplus };
