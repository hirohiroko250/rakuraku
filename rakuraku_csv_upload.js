const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');
const wait = ms => new Promise(r => setTimeout(r, ms));

const RAKURAKU_LOGIN = 'https://www.anyschool.jp/rakuraku_eduplus/k/menu.aspx';
const UPLOAD_URL = 'https://www.anyschool.jp/rakuraku_eduplus/k/file_upload.aspx?mode=3';
const USER_LIST_URL = 'https://www.anyschool.jp/rakuraku_eduplus/k/user_list.aspx';
const RAKURAKU_ID = process.env.RAKURAKU_ID || 'arima';
const RAKURAKU_PW = process.env.RAKURAKU_PW || 'b87w';
const CSV_PATH = path.resolve(__dirname, 'rakuraku_upload.csv');
const ZIP_PATH = path.resolve(__dirname, 'rakuraku_upload.zip');

async function main() {
  console.log('=== らくらくCSVアップロード（メインページ方式） ===\n');

  const browser = await puppeteer.launch({
    headless: false,
    defaultViewport: null,
    args: ['--start-maximized', '--new-window'],
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  });

  const page = await browser.newPage();

  // ダイアログ自動承認
  page.on('dialog', async dialog => {
    console.log('ダイアログ: ' + dialog.message());
    await dialog.accept();
  });

  // ログイン
  console.log('ログイン中...');
  await page.goto(RAKURAKU_LOGIN, { waitUntil: 'networkidle2', timeout: 30000 });
  await page.type('input[type="text"]', RAKURAKU_ID);
  await page.type('input[type="password"]', RAKURAKU_PW);
  await page.click('input[type="image"], input[type="submit"]');
  await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 30000 });
  console.log('ログイン成功');

  // CSVをZIPに圧縮
  console.log('\nCSVをZIPに圧縮...');
  const { execSync } = require('child_process');
  // 既存のZIPを削除
  try { fs.unlinkSync(ZIP_PATH); } catch(e) {}
  // ZIP内のファイル名を「ユーザー基本情報.csv」にするためコピーしてからZIP化
  const namedCsvPath = path.resolve(__dirname, 'ユーザー基本情報.csv');
  fs.copyFileSync(CSV_PATH, namedCsvPath);
  execSync(`powershell -Command "Compress-Archive -Path '${namedCsvPath}' -DestinationPath '${ZIP_PATH}' -Force"`, { stdio: 'pipe' });
  try { fs.unlinkSync(namedCsvPath); } catch(e) {}
  console.log('ZIP生成完了: ' + ZIP_PATH + ' (' + fs.statSync(ZIP_PATH).size + ' bytes)');

  // メインページで直接アップロード画面を開く
  console.log('\nアップロードページへ直接遷移...');
  await page.goto(UPLOAD_URL, { waitUntil: 'networkidle2', timeout: 30000 });
  await wait(2000);
  console.log('URL: ' + page.url());

  // ファイル選択
  console.log('\nファイルを選択...');
  const fileInput = await page.$('input[type="file"][name="idfile"]');

  if (fileInput) {
    // Puppeteerの標準uploadFileを使用
    await fileInput.uploadFile(ZIP_PATH);
    await wait(1000);

    const fileVal = await page.evaluate(() => {
      const f = document.querySelector('input[name="idfile"]');
      return f ? f.value : 'not found';
    });
    console.log('ファイル値: ' + fileVal);

    if (!fileVal || fileVal === 'not found') {
      // CDPフォールバック
      console.log('uploadFile失敗、CDPで再試行...');
      const client = await page.createCDPSession();
      const { root } = await client.send('DOM.getDocument');
      const { nodeId } = await client.send('DOM.querySelector', {
        nodeId: root.nodeId,
        selector: 'input[type="file"][name="idfile"]',
      });
      await client.send('DOM.setFileInputFiles', {
        nodeId: nodeId,
        files: [ZIP_PATH],
      });
      const fileVal2 = await page.evaluate(() => document.querySelector('input[name="idfile"]').value);
      console.log('CDPファイル値: ' + fileVal2);
    }

    // アップロードボタンクリック
    console.log('\nアップロードボタンをクリック...');
    await Promise.all([
      page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 30000 }).catch(() => {}),
      page.evaluate(() => __doPostBack('btnConfirm', '')),
    ]);
    await wait(5000);

    // 結果確認
    const resultText = await page.evaluate(() => document.body.innerText);
    console.log('\n--- 結果 ---');
    console.log(resultText.substring(0, 500));

    if (resultText.includes('件')) {
      console.log('\n=== 登録成功！ ===');
    }
  } else {
    console.log('ファイル入力が見つかりません');
  }

  // ユーザー一覧で確認
  console.log('\nユーザー一覧で確認...');
  await page.goto(USER_LIST_URL + '?dummy=' + Date.now(), { waitUntil: 'networkidle2', timeout: 30000 });
  await wait(2000);
  const found = await page.evaluate(() => document.body.innerText.includes('テスト塾'));
  console.log('「テスト塾」: ' + (found ? '登録されています！' : '見つかりません'));

  console.log('\nCtrl+C で終了');
  await new Promise(() => {});
}

main().catch(err => {
  console.error('エラー:', err.message);
  process.exit(1);
});
