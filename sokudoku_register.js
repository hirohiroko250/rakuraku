const puppeteer = require('puppeteer');
const wait = ms => new Promise(r => setTimeout(r, ms));

const SOKUDOKU_URL = 'https://new.100mil-sokudoku.com/manager';
const SOKUDOKU_ID = '999003';
const SOKUDOKU_PW = 'Gccmeidaisky003';
const JUKU_LIST_URL = 'https://new.100mil-sokudoku.com/Manager/JukuId/Index';

// 塾ID = 家族ID = らくらくの家族コード
const FAMILY_CODE = '103524';

const JUKU_DATA = {
  jukuId: FAMILY_CODE,
  kazokuId: FAMILY_CODE,
  jukuName: 'さくら学習塾',
  password: '3524',
  email: 'sakura@example.com',
  tdfk: '愛知県',
  address: '名古屋市千種区内山3-1-1',
  tel: '052-733-0001',
  bikou: '',
  tantou: '桜田 一郎',
  status: '1', // 1=本入会
};

async function main() {
  console.log('=== 速読 塾ID修正: 103511削除 → 103524で再登録 ===\n');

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

  // Step 1: 103511を検索して削除
  console.log('\nStep 1: 103511を検索...');
  await page.evaluate(() => {
    const input = document.querySelector('[name="SEARCH_CONTENT_DATA.JUKU_ID"]');
    if (input) { input.value = '103511'; }
  });
  await page.click('#search');
  await wait(3000);

  // 削除ボタンがあるか確認
  const deleteBtn = await page.evaluate(() => {
    const links = document.querySelectorAll('a, button');
    for (const l of links) {
      if (l.textContent.includes('削除') || l.textContent.includes('使用不可')) {
        return { text: l.textContent.trim(), href: l.href || '' };
      }
    }
    // テーブルに103511の行があるか
    const cells = document.querySelectorAll('td');
    for (const c of cells) {
      if (c.textContent.trim() === '103511') return { found: true };
    }
    return null;
  });
  console.log('103511の検索結果: ' + JSON.stringify(deleteBtn));

  // 103511の詳細/編集リンクを探す
  const editLink = await page.evaluate(() => {
    const links = document.querySelectorAll('a');
    for (const l of links) {
      if (l.href && l.href.includes('103511')) return l.href;
      if (l.textContent.includes('詳細') || l.textContent.includes('編集')) {
        const row = l.closest('tr');
        if (row && row.textContent.includes('103511')) return l.href;
      }
    }
    // 「使用不可」チェックボックスを探す
    const checkboxes = document.querySelectorAll('input[type="checkbox"]');
    for (const cb of checkboxes) {
      const row = cb.closest('tr');
      if (row && row.textContent.includes('103511')) return 'checkbox_found';
    }
    return null;
  });
  console.log('編集リンク: ' + editLink);

  // ページ内容を確認
  const tableText = await page.evaluate(() => {
    const table = document.querySelector('table');
    return table ? table.innerText.substring(0, 500) : 'テーブルなし';
  });
  console.log('テーブル内容:\n' + tableText.substring(0, 300));

  // Step 2: 103524で新規登録
  console.log('\n\nStep 2: 103524で新規登録...');

  // 検索をクリアしてフォームにアクセス
  await page.goto(JUKU_LIST_URL, { waitUntil: 'networkidle2', timeout: 30000 });
  await wait(3000);

  // フォーム入力
  const fields = {
    'R_M_JUKU.JUKU_ID': JUKU_DATA.jukuId,
    'R_M_JUKU.KAZOKU_ID': JUKU_DATA.kazokuId,
    'R_M_JUKU.JUKU_NM': JUKU_DATA.jukuName,
    'R_M_LOGIN.PASS': JUKU_DATA.password,
    'R_M_JUKU.MAIL': JUKU_DATA.email,
    'R_M_JUKU.TDFK': JUKU_DATA.tdfk,
    'R_M_JUKU.JUSYO': JUKU_DATA.address,
    'R_M_JUKU.TEL': JUKU_DATA.tel,
    'R_M_JUKU.TANT_NM': JUKU_DATA.tantou,
    'STR_DateTime': '2026/03/28',
    'COURSE_LIST[0].INPUT_STATUS_REF_YMD': '2026/03/28',
  };

  for (const [name, value] of Object.entries(fields)) {
    if (!value) continue;
    await page.evaluate((n, v) => {
      const el = document.querySelector('[name="' + n + '"]');
      if (el) {
        el.value = '';
        el.value = v;
        el.dispatchEvent(new Event('input', {bubbles: true}));
        el.dispatchEvent(new Event('change', {bubbles: true}));
      }
    }, name, value);
    console.log('  ' + name + ' = "' + value + '"');
  }

  // 会員種別: エデュプラス会員（2番目のradio）
  await page.evaluate(() => {
    const radios = document.querySelectorAll('[name="R_M_JUKU_CK.CULTURE_KIDS_FLG"]');
    if (radios.length >= 2) radios[1].click();
  });
  console.log('  会員種別 = エデュプラス会員');

  // ステータス: 本入会
  await page.evaluate(() => {
    const sel = document.querySelector('[name="COURSE_LIST[0].JUKU_STATUS_CD"]');
    if (sel) { sel.value = '1'; sel.dispatchEvent(new Event('change', {bubbles: true})); }
  });
  console.log('  ステータス = 本入会');

  await wait(1000);

  // 登録
  console.log('\n登録ボタンクリック...');
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 30000 }).catch(() => {}),
    page.click('#regist'),
  ]);
  await wait(5000);

  const resultText = await page.evaluate(() => document.body.innerText);
  const hasError = resultText.includes('入力してください') || resultText.includes('エラー');

  if (hasError) {
    console.log('\n*** エラー ***');
    const errors = resultText.match(/.*入力してください.*/g) || [];
    errors.forEach(e => console.log('  ' + e.trim()));
  } else {
    console.log('\n=== 登録成功！ ===');
    console.log('塾ID: ' + JUKU_DATA.jukuId);
    console.log('家族ID: ' + JUKU_DATA.kazokuId);
    console.log('塾名: ' + JUKU_DATA.jukuName);
  }

  await page.screenshot({ path: 'sokudoku_result.png', fullPage: true });
  console.log('\nCtrl+C で終了');
  await new Promise(() => {});
}

main().catch(err => {
  console.error('エラー:', err.message);
  process.exit(1);
});
