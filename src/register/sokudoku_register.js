const puppeteer = require('puppeteer');

const {
  SOKUDOKU_URL, SOKUDOKU_JUKU_LIST: JUKU_LIST_URL,
  SOKUDOKU_ID, SOKUDOKU_PW,
  validateRequiredEnv,
} = require('../lib/config');
const { sendTelegram, waitForTelegramCallback } = require('../lib/telegram');
const { wait } = require('../lib/browser');

validateRequiredEnv(['TELEGRAM_TOKEN', 'TELEGRAM_CHAT_ID', 'SOKUDOKU_ID', 'SOKUDOKU_PW']);

/**
 * 速読管理システムに塾IDを登録
 * @param {object} data - { familyCode, jukuName, password, email, prefecture, address, tel, tantou, formType: 'contract'|'trial' }
 */
async function registerSokudoku(data) {
  const jukuId = data.familyCode;
  console.log('=== 速読 塾ID登録: ' + data.jukuName + ' ===\n');
  console.log('塾ID: ' + jukuId);

  const browser = await puppeteer.launch({
    headless: false,
    defaultViewport: null,
    args: ['--start-maximized', '--new-window'],
  });

  const page = await browser.newPage();
  page.on('dialog', async dialog => {
    console.log('ダイアログ: ' + dialog.message());
    await dialog.accept();
  });

  // ログイン
  console.log('ログイン中...');
  await page.goto(SOKUDOKU_URL, { waitUntil: 'networkidle2', timeout: 30000 });
  await wait(2000);
  await page.type('#INPUT_LOGIN_ID', SOKUDOKU_ID);
  await page.type('#M_LOGIN_PASS', SOKUDOKU_PW);
  await page.click('#login');
  await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 30000 }).catch(() => {});
  await wait(2000);
  console.log('ログイン成功');

  // 塾ID一覧へ
  await page.goto(JUKU_LIST_URL, { waitUntil: 'networkidle2', timeout: 30000 });
  await wait(3000);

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
    'COURSE_LIST[0].INPUT_STATUS_REF_YMD': today,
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

  // 会員種別の確認 → Telegram通知
  console.log('\n会員種別の確認をTelegramに送信...');
  const memberReply = await waitForTelegramCallback(
    `❓ <b>速読 会員種別確認</b>\n\n` +
    `塾名: ${data.jukuName}\n` +
    `塾ID: ${jukuId}\n\n` +
    `この塾の会員種別を選択してください。`,
    [
      [
        { text: '🟡 カルチャーキッズ会員', callback_data: 'sk_ck' },
        { text: '🔵 エデュプラス会員', callback_data: 'sk_edu' },
        { text: '⚪ 非会員', callback_data: 'sk_none' },
      ]
    ]
  );

  // 会員種別を設定（速読は3択: カルチャーキッズ/エデュプラス/非会員）
  let memberTypeText = 'カルチャーキッズ会員';
  if (memberReply === 'sk_edu') {
    // エデュプラス会員（2番目のradio）
    await page.evaluate(() => {
      const radios = document.querySelectorAll('[name="R_M_JUKU_CK.CULTURE_KIDS_FLG"]');
      if (radios.length >= 2) radios[1].click();
    });
    memberTypeText = 'エデュプラス会員';
  } else if (memberReply === 'sk_none') {
    // 非会員（3番目のradio）
    await page.evaluate(() => {
      const radios = document.querySelectorAll('[name="R_M_JUKU_CK.CULTURE_KIDS_FLG"]');
      if (radios.length >= 3) radios[2].click();
    });
    memberTypeText = '非会員';
  } else {
    // カルチャーキッズ会員（1番目のradio）
    await page.evaluate(() => {
      const radios = document.querySelectorAll('[name="R_M_JUKU_CK.CULTURE_KIDS_FLG"]');
      if (radios.length >= 1) radios[0].click();
    });
  }
  console.log('  会員種別 = ' + memberTypeText);

  // ステータス（契約フォーム→本入会、体験フォーム→体験中）
  const statusValue = data.formType === 'trial' ? '3' : '1';
  await page.evaluate((val) => {
    const sel = document.querySelector('[name="COURSE_LIST[0].JUKU_STATUS_CD"]');
    if (sel) { sel.value = val; sel.dispatchEvent(new Event('change', {bubbles:true})); }
  }, statusValue);
  console.log('  ステータス = ' + (statusValue === '1' ? '本入会' : '体験中'));
  console.log('  フォーム種別: ' + (data.formType === 'trial' ? '体験フォーム→体験中' : '契約フォーム→本入会'));

  await wait(1000);

  // 登録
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
      `⚠️ <b>速読 塾ID重複</b>\n\n` +
      `塾名: ${data.jukuName}\n` +
      `試行ID: ${jukuId}\n` +
      `手動で確認してください。`
    );
    await browser.close();
    return { success: false, reason: 'duplicate' };
  }

  console.log('\n=== 登録成功！ ===');
  await sendTelegram(
    `✅ <b>速読 塾登録完了</b>\n\n` +
    `塾名: ${data.jukuName}\n` +
    `塾ID: ${jukuId}\n` +
    `家族ID: ${jukuId}\n` +
    `会員種別: ${memberTypeText}\n` +
    `ステータス: ${statusValue === '1' ? '本入会' : '体験中'}\n` +
    `フォーム: ${data.formType === 'trial' ? '体験' : '契約'}`
  );

  await browser.close();
  return { success: true, jukuId };
}

// テスト実行
async function main() {
  const result = await registerSokudoku({
    familyCode: '103524',
    jukuName: 'さくら学習塾',
    password: '3524',
    email: 'sakura@example.com',
    prefecture: '愛知県',
    address: '名古屋市千種区内山3-1-1',
    tel: '052-733-0001',
    tantou: '桜田 一郎',
    formType: 'contract',
  });
  console.log('\n結果:', JSON.stringify(result));
}

main().catch(err => { console.error('エラー:', err.message); process.exit(1); });

module.exports = { registerSokudoku };
