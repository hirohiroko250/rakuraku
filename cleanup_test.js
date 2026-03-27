const puppeteer = require('puppeteer');
const wait = ms => new Promise(r => setTimeout(r, ms));

async function main() {
  console.log('=== テストデータ削除 ===\n');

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

  // 1. らくらく - テスト塾/テストフロー塾/さくら学習塾を削除
  console.log('--- 1. らくらく テストデータ削除 ---');
  await page.goto('https://www.anyschool.jp/rakuraku_eduplus/k/menu.aspx', { waitUntil: 'networkidle2', timeout: 30000 });
  await wait(2000);
  await page.type('input[type="text"]', 'arima');
  await page.type('input[type="password"]', 'b87w');
  await page.click('input[type="image"], input[type="submit"]');
  await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 30000 });
  console.log('  ログイン成功');

  // テスト塾(103524)、テストフロー塾、テスト塾の削除
  const testCodes = ['103524']; // さくら学習塾の家族コード
  // テスト塾/テストフロー塾のindexを検索して削除
  await page.evaluate(() => moveToUserList());
  await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 30000 });
  await wait(2000);

  // さくら学習塾を検索
  const searchNames = ['さくら学習塾', 'テスト塾', 'テストフロー塾'];
  for (const name of searchNames) {
    console.log('\n  「' + name + '」を検索...');
    // フリガナ検索
    await page.evaluate((n) => {
      const input = document.querySelector('[name="FRM$CPH$txtNameSearch"]') ||
                    document.querySelector('[name="FRM$CPH$txtName"]');
      if (input) { input.value = n; }
    }, name);

    // 検索ボタン
    await page.click('[name="FRM$CPH$btnNameSearch"]').catch(() => {});
    await wait(3000);

    // 該当する詳細リンクを探す
    const detailLinks = await page.evaluate((searchName) => {
      const links = [];
      const rows = document.querySelectorAll('tr');
      for (const row of rows) {
        if (row.textContent.includes(searchName)) {
          const link = row.querySelector('a[href*="user_manager"]');
          if (link) links.push(link.href);
        }
      }
      return links;
    }, name);

    if (detailLinks.length > 0) {
      for (const link of detailLinks) {
        console.log('  詳細ページへ: ' + link);
        await page.goto(link, { waitUntil: 'networkidle2', timeout: 30000 });
        await wait(2000);

        // 削除ボタンクリック
        await page.evaluate(() => {
          const btn = document.querySelector('[name="FRM$CPH$btnDelete"]');
          if (btn) btn.click();
        });
        await wait(5000);
        console.log('  ✅ 「' + name + '」を削除しました');
        // ユーザー一覧に戻る
        await page.evaluate(() => moveToUserList());
        await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 30000 }).catch(() => {});
        await wait(2000);
      }
    } else {
      console.log('  見つかりませんでした');
    }
  }

  // 2. 速読 - さくら学習塾(103524)を使用不可に
  console.log('\n--- 2. 速読 テストデータ ---');
  console.log('  103524（さくら学習塾）は手動で使用不可に設定済み');

  // 3. eduplus - 103524 と 03524
  console.log('\n--- 3. eduplus テストデータ ---');
  console.log('  eduplusの削除はシステム上手動対応が必要です');
  console.log('  対象: 103524, 03524（さくら学習塾）');

  console.log('\n=== 完了 ===');
  console.log('ブラウザで結果を確認してください。Ctrl+C で終了');
  await new Promise(() => {});
}

main().catch(err => { console.error('エラー:', err.message); process.exit(1); });
