const puppeteer = require('puppeteer');
const https = require('https');
const wait = ms => new Promise(r => setTimeout(r, ms));

const ANPRO_URL = 'https://anpro.jp/';
const JUKU_LIST_URL = 'https://anpro.jp/JukuId/Index';
const ANPRO_ID = '999003';
const ANPRO_PW = 'Gccmeidaisky003';

const TELEGRAM_TOKEN = '8747647853:AAGdZh8StRFPie6Q9fUsLCecojSCqhMgpho';
const TELEGRAM_CHAT_ID = '-5016632212';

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
    }, res => { let d=''; res.on('data',c=>d+=c); res.on('end',()=>resolve(JSON.parse(d))); });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

let telegramOffset = 0;

function telegramAPI(method, params) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify(params);
    const req = https.request({
      hostname: 'api.telegram.org',
      path: '/bot' + TELEGRAM_TOKEN + '/' + method,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    }, res => { let d=''; res.on('data',c=>d+=c); res.on('end',()=>resolve(JSON.parse(d))); });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

/**
 * Telegramにボタン付きメッセージを送信し、コールバックを待機（最大5分）
 */
async function waitForTelegramCallback(text, buttons) {
  // 現在のoffsetを更新
  const updates = await telegramAPI('getUpdates', { offset: telegramOffset, timeout: 1 });
  if (updates.ok) for (const u of updates.result) telegramOffset = u.update_id + 1;

  await sendTelegram(text, { inline_keyboard: buttons });
  console.log('  Telegramの返信を待機中...');

  const timeout = Date.now() + 300000;
  while (Date.now() < timeout) {
    const res = await telegramAPI('getUpdates', { offset: telegramOffset, timeout: 5 });
    if (res.ok && res.result.length > 0) {
      for (const u of res.result) {
        telegramOffset = u.update_id + 1;
        if (u.callback_query) {
          await telegramAPI('answerCallbackQuery', { callback_query_id: u.callback_query.id, text: '確認しました' });
          return u.callback_query.data;
        }
      }
    }
    await wait(2000);
  }
  console.log('  タイムアウト。デフォルト（会員）を適用');
  return 'ck_member';
}

/**
 * anpro.jpにプログラミング塾IDを登録
 * @param {object} data - { familyCode, jukuName, password, email, prefecture, address, tel, tantou, courses: ['minecraft','gamecreators'], entryType: 'contract'|'trial' }
 */
async function registerAnpro(data) {
  const jukuId = data.familyCode;
  console.log('=== anpro.jp 塾ID登録: ' + data.jukuName + ' ===\n');
  console.log('塾ID: ' + jukuId);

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
  console.log('ログイン中...');
  await page.goto(ANPRO_URL, { waitUntil: 'networkidle2', timeout: 30000 });
  await wait(2000);
  await page.type('#INPUT_LOGIN_ID', ANPRO_ID);
  await page.type('#M_LOGIN_PASS', ANPRO_PW);
  await page.click('#login');
  await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 30000 }).catch(() => {});
  await wait(2000);
  console.log('ログイン成功');

  // 塾ID一覧へ
  await page.goto(JUKU_LIST_URL, { waitUntil: 'networkidle2', timeout: 30000 });
  await wait(3000);

  // フォーム要素名を取得
  console.log('\nフォーム要素を確認...');
  const formElements = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('input, select')).map(el => ({
      type: el.type || el.tagName,
      name: el.name || '',
      id: el.id || '',
    })).filter(el => el.name && el.type !== 'hidden');
  });
  formElements.forEach(el => console.log('  [' + el.type + '] name="' + el.name + '" id="' + el.id + '"'));

  // データ入力
  console.log('\nデータ入力...');
  const today = new Date().toISOString().split('T')[0].replace(/-/g, '/');

  const fields = {
    'R_M_JUKU.JUKU_ID': jukuId,
    'R_M_JUKU.KAZOKU_ID': jukuId,
    'R_M_JUKU.JUKU_NM': data.jukuName,
    'R_M_LOGIN.PASS': data.password || jukuId.slice(-4),
    'R_M_JUKU.MAIL': data.email || '',
    'R_M_JUKU.TDFK': data.prefecture || '',
    'R_M_JUKU.JUSYO': data.address || '',
    'R_M_JUKU.TEL': data.tel || '',
    'R_M_JUKU.BIKO': data.bikou || '',
    'R_M_JUKU.TANT_NM': data.tantou || '',
    'STR_DateTime': today,
  };

  for (const [name, value] of Object.entries(fields)) {
    if (!value) continue;
    const set = await page.evaluate((n, v) => {
      const el = document.querySelector('[name="' + n + '"]');
      if (el) { el.value = v; el.dispatchEvent(new Event('input', {bubbles:true})); return true; }
      return false;
    }, name, value);
    if (set) console.log('  ' + name + ' = "' + value + '"');
  }

  // カルチャーキッズ会員の確認 → Telegram通知
  console.log('\nカルチャーキッズ会員の確認をTelegramに送信...');
  const ckReply = await waitForTelegramCallback(
    `❓ <b>カルチャーキッズ会員確認</b>\n\n` +
    `塾名: ${data.jukuName}\n` +
    `塾ID: ${jukuId}\n\n` +
    `この塾はカルチャーキッズ会員ですか？`,
    [
      [
        { text: '✅ 会員', callback_data: 'ck_member' },
        { text: '❌ 非会員', callback_data: 'ck_nonmember' },
      ]
    ]
  );

  const isCKMember = ckReply === 'ck_member';
  await page.evaluate((isMember) => {
    const radios = document.querySelectorAll('[name="R_M_JUKU_CK.CULTURE_KIDS_FLG"]');
    if (isMember && radios.length >= 1) radios[0].click(); // 会員
    else if (!isMember && radios.length >= 2) radios[1].click(); // 非会員
  }, isCKMember);
  console.log('  カルチャーキッズ会員 = ' + (isCKMember ? '会員' : '非会員'));

  // コースステータス設定（体験フォーム→体験中、契約フォーム→本入会）
  const courses = data.courses || ['minecraft'];
  const statusValue = data.formType === 'trial' ? '3' : '1'; // 3=体験中, 1=本入会
  console.log('  フォーム種別: ' + (data.formType === 'trial' ? '体験フォーム→体験中' : '契約フォーム→本入会'));

  // マイクラコースのステータス
  if (courses.includes('minecraft')) {
    const mcStatus = await page.evaluate((val) => {
      const selects = document.querySelectorAll('select');
      for (const sel of selects) {
        if (sel.name.includes('COURSE_LIST[0]') && sel.name.includes('JUKU_STATUS_CD')) {
          sel.value = val; sel.dispatchEvent(new Event('change', {bubbles:true})); return true;
        }
      }
      return false;
    }, statusValue);
    if (mcStatus) console.log('  マイクラコース ステータス = ' + (statusValue === '1' ? '本入会' : '体験中'));

    // マイクラ反映日
    await page.evaluate((today) => {
      const inputs = document.querySelectorAll('input');
      for (const inp of inputs) {
        if (inp.name.includes('COURSE_LIST[0]') && inp.name.includes('INPUT_STATUS_REF_YMD')) {
          inp.value = today; return;
        }
      }
    }, today);
  }

  // ゲームクリエイターズコースのステータス
  if (courses.includes('gamecreators')) {
    const gccStatus = await page.evaluate((val) => {
      const selects = document.querySelectorAll('select');
      for (const sel of selects) {
        if (sel.name.includes('COURSE_LIST[1]') && sel.name.includes('JUKU_STATUS_CD')) {
          sel.value = val; sel.dispatchEvent(new Event('change', {bubbles:true})); return true;
        }
      }
      return false;
    }, statusValue);
    if (gccStatus) console.log('  ゲームクリエイターズ ステータス = ' + (statusValue === '1' ? '本入会' : '体験中'));

    await page.evaluate((today) => {
      const inputs = document.querySelectorAll('input');
      for (const inp of inputs) {
        if (inp.name.includes('COURSE_LIST[1]') && inp.name.includes('INPUT_STATUS_REF_YMD')) {
          inp.value = today; return;
        }
      }
    }, today);
  }

  await wait(1000);
  await page.screenshot({ path: 'anpro_before.png', fullPage: true });

  // 登録ボタン
  console.log('\n登録ボタンクリック...');
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 30000 }).catch(() => {}),
    page.click('#regist'),
  ]);
  await wait(5000);

  // 結果確認
  const resultText = await page.evaluate(() => document.body.innerText);
  const isDuplicate = resultText.includes('重複') || resultText.includes('既に') || resultText.includes('登録済');

  if (isDuplicate) {
    console.log('\n*** 塾ID重複 ***');
    await sendTelegram(
      `⚠️ <b>anpro 塾ID重複</b>\n\n` +
      `塾名: ${data.jukuName}\n` +
      `試行ID: ${jukuId}\n` +
      `手動で確認してください。`
    );
    await browser.close();
    return { success: false, reason: 'duplicate' };
  }

  console.log('\n=== 登録成功！ ===');
  const coursesText = courses.map(c => c === 'minecraft' ? 'マイクラコース' : 'ゲームクリエイターズコース').join(', ');
  await sendTelegram(
    `✅ <b>anpro プログラミング塾登録完了</b>\n\n` +
    `塾名: ${data.jukuName}\n` +
    `塾ID: ${jukuId}\n` +
    `家族ID: ${jukuId}\n` +
    `コース: ${coursesText}\n` +
    `ステータス: ${statusValue === '1' ? '本入会' : '体験中'}\n` +
    `カルチャーキッズ: ${isCKMember ? '会員' : '非会員'}\n` +
    `フォーム: ${data.formType === 'trial' ? '体験' : '契約'}`
  );

  await browser.close();
  return { success: true, jukuId };
}

// テスト実行
async function main() {
  const result = await registerAnpro({
    familyCode: '103524',
    jukuName: 'さくら学習塾',
    password: '3524',
    email: 'sakura@example.com',
    prefecture: '愛知県',
    address: '名古屋市千種区内山3-1-1',
    tel: '052-733-0001',
    tantou: '桜田 一郎',
    courses: ['minecraft'],
    formType: 'contract', // 'contract'=契約フォーム→本入会, 'trial'=体験フォーム→体験中
  });
  console.log('\n結果:', JSON.stringify(result));
}

main().catch(err => { console.error('エラー:', err.message); process.exit(1); });

module.exports = { registerAnpro };
