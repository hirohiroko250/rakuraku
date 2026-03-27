const puppeteer = require('puppeteer');
const wait = ms => new Promise(r => setTimeout(r, ms));

const RAKURAKU_LOGIN = 'https://www.anyschool.jp/rakuraku_eduplus/k/menu.aspx';
const USER_LIST_URL = 'https://www.anyschool.jp/rakuraku_eduplus/k/user_list.aspx';
const RAKURAKU_ID = process.env.RAKURAKU_ID || 'arima';
const RAKURAKU_PW = process.env.RAKURAKU_PW || 'b87w';

async function main() {
  console.log('=== エクセル取込画面の解析 ===\n');

  const browser = await puppeteer.launch({
    headless: false,
    defaultViewport: null,
    args: ['--start-maximized', '--new-window'],
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  });

  const page = await browser.newPage();

  // ログイン
  console.log('ログイン中...');
  await page.goto(RAKURAKU_LOGIN, { waitUntil: 'networkidle2', timeout: 30000 });
  await page.type('input[type="text"]', RAKURAKU_ID);
  await page.type('input[type="password"]', RAKURAKU_PW);
  await page.click('input[type="image"], input[type="submit"]');
  await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 30000 });
  console.log('ログイン成功\n');

  // ユーザー一覧へ
  await page.goto(USER_LIST_URL + '?dummy=' + Date.now(), { waitUntil: 'networkidle2', timeout: 30000 });
  await wait(2000);

  // EXCEL取り込み画像をクリック
  console.log('EXCEL取り込みボタンをクリック...');
  const clicked = await page.evaluate(() => {
    const img = document.querySelector('img[alt="EXCEL取り込み"]');
    if (img) {
      const parent = img.closest('a') || img.parentElement;
      if (parent) {
        parent.click();
        return 'clicked parent: ' + (parent.href || parent.getAttribute('onclick') || 'no href');
      }
      img.click();
      return 'clicked img';
    }
    return 'not found';
  });
  console.log('  結果: ' + clicked);

  await wait(3000);

  // 新しいページ/ポップアップがあるか確認
  const pages = await browser.pages();
  console.log('  開いているページ数: ' + pages.length);

  // 現在のページまたは新しいページの内容を確認
  const targetPage = pages[pages.length - 1];
  console.log('  現在のURL: ' + targetPage.url());

  // フォーム要素を解析
  const formElements = await targetPage.evaluate(() => {
    const result = [];
    document.querySelectorAll('input, select, textarea, label').forEach(el => {
      if (el.tagName === 'LABEL') {
        result.push({ tag: 'LABEL', text: el.textContent.trim() });
      } else if (el.name || el.type === 'file') {
        result.push({
          tag: el.tagName,
          type: el.type || '',
          name: el.name || '',
          id: el.id || '',
          accept: el.accept || '',
        });
      }
    });
    return result;
  });

  console.log('\n--- アップロード画面の要素 ---');
  formElements.forEach(el => {
    if (el.tag === 'LABEL') {
      console.log('  [ラベル] ' + el.text);
    } else {
      let line = '  [' + el.type + '] name="' + el.name + '"';
      if (el.accept) line += ' accept="' + el.accept + '"';
      console.log(line);
    }
  });

  // ページのテキストを取得
  const bodyText = await targetPage.evaluate(() => document.body.innerText);
  console.log('\n--- ページテキスト ---');
  console.log(bodyText.substring(0, 2000));

  console.log('\nCtrl+C で終了');
  await new Promise(() => {});
}

main().catch(err => {
  console.error('エラー:', err.message);
  process.exit(1);
});
