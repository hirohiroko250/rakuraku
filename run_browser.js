const puppeteer = require('puppeteer');

const SCRIPT_URL = 'https://script.google.com/d/1z32pJNiJILUIC191MRgqiFunWD3PeJW9y5czouDleilQfbRTi3OPb3Ns/edit';

(async () => {
  console.log('ブラウザを起動中...');
  const browser = await puppeteer.launch({
    headless: false,
    defaultViewport: null,
    args: ['--start-maximized'],
    // 一時プロファイルを使用（既存Chromeと競合しない）
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  });

  const pages = await browser.pages();
  const page = pages[0] || await browser.newPage();

  console.log('Apps Script エディタを開いています...');
  await page.goto(SCRIPT_URL, { waitUntil: 'networkidle2', timeout: 60000 });
  await page.waitForTimeout(5000);

  // setup_all.gs ファイルを選択
  console.log('setup_all.gs を選択中...');
  try {
    // ファイル一覧からsetup_all.gsをクリック
    const fileElements = await page.$$('[data-resource-name]');
    for (const el of fileElements) {
      const name = await el.evaluate(e => e.getAttribute('data-resource-name'));
      if (name && name.includes('setup_all')) {
        await el.click();
        console.log('setup_all.gs を選択しました');
        break;
      }
    }
  } catch (e) {
    console.log('ファイル選択をスキップ:', e.message);
  }

  await page.waitForTimeout(3000);

  // 関数セレクタで setupAll を選択
  console.log('setupAll 関数を選択中...');
  try {
    // 関数ドロップダウンをクリック
    const selectElement = await page.$('.script-play-function-selector select, [aria-label*="function"]');
    if (selectElement) {
      await selectElement.select('setupAll');
      console.log('setupAll を選択しました');
    }
  } catch (e) {
    console.log('関数選択をスキップ:', e.message);
  }

  await page.waitForTimeout(2000);

  // 実行ボタンをクリック
  console.log('実行ボタンをクリック中...');
  try {
    const runButton = await page.$('[aria-label="実行"], [aria-label="Run"], button[data-tooltip*="Run"], button[data-tooltip*="実行"]');
    if (runButton) {
      await runButton.click();
      console.log('実行ボタンをクリックしました');
    } else {
      console.log('実行ボタンが見つかりませんでした。手動で▶実行をクリックしてください。');
    }
  } catch (e) {
    console.log('実行ボタンクリックをスキップ:', e.message);
  }

  console.log('');
  console.log('ブラウザが開いています。');
  console.log('もし自動実行されなかった場合は、手動で setup_all.gs > setupAll > ▶実行 をクリックしてください。');
  console.log('実行完了後、Ctrl+C で終了してください。');

  // ブラウザを閉じない（ユーザーが確認できるように）
  await new Promise(() => {});
})();
