const puppeteer = require('puppeteer');
const wait = ms => new Promise(r => setTimeout(r, ms));

const FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSe68b1wB5Fs_0GnhicRnx38gT5Jb2-Kj1gsEOBjC33Wh93MsQ/viewform';

async function main() {
  console.log('=== Googleフォーム テスト送信 ===\n');

  const browser = await puppeteer.launch({
    headless: false,
    defaultViewport: null,
    args: ['--start-maximized', '--new-window'],
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  });

  const page = await browser.newPage();

  console.log('フォームを開いています...');
  await page.goto(FORM_URL, { waitUntil: 'networkidle2', timeout: 30000 });
  await wait(3000);

  // メールアドレス入力
  console.log('メールアドレス入力...');
  const emailInput = await page.$('input[type="email"]');
  if (emailInput) {
    await emailInput.type('testflow@example.com');
  }
  await wait(500);

  // ページ1: お客様情報確認 → 「はじめてお問い合わせ」を選択
  console.log('ページ1: お客様情報確認...');
  // Google Formsのラジオボタンはdiv[role="radio"][data-value="..."]
  await page.evaluate(() => {
    const options = document.querySelectorAll('[role="option"], [role="radio"], [data-value]');
    for (const o of options) {
      const val = o.getAttribute('data-value') || o.textContent || '';
      if (val.includes('はじめて')) { o.click(); return; }
    }
    // ラベルテキストでクリック
    const labels = document.querySelectorAll('label, span');
    for (const l of labels) {
      if (l.textContent.includes('はじめて')) { l.click(); return; }
    }
  });
  await wait(1000);

  // 「次へ」ボタンをクリック
  console.log('次へクリック...');
  await clickNext(page);
  await wait(3000);

  // 現在のページを確認
  const pageText1 = await page.evaluate(() => document.body.innerText.substring(0, 300));
  console.log('現在のページ: ' + pageText1.substring(0, 100));

  // ページ3: 申込種別 → 「お申込」を選択
  console.log('ページ3: 申込種別...');
  await page.evaluate(() => {
    const radios = document.querySelectorAll('[role="radio"]');
    for (const r of radios) {
      if (r.textContent.includes('お申込')) {
        r.click();
        return;
      }
    }
    if (radios.length >= 1) radios[0].click();
  });
  await wait(1000);
  await clickNext(page);
  await wait(2000);

  // ページ4: 塾・教室情報
  console.log('ページ4: 塾・教室情報...');
  await fillTextInputs(page, [
    'テストフロー塾',
    'テストフロージュク',
  ]);
  // 会社（法人）を選択
  await page.evaluate(() => {
    const radios = document.querySelectorAll('[role="radio"]');
    for (const r of radios) {
      if (r.textContent.includes('会社')) { r.click(); return; }
    }
    if (radios.length >= 1) radios[0].click();
  });
  await wait(500);
  await clickNext(page);
  await wait(2000);

  // ページ5: 代表者情報
  console.log('ページ5: 代表者情報...');
  await fillTextInputs(page, [
    'フロー太郎',
    'フロータロウ',
    '代表',
    'だいひょう',
  ]);
  await clickNext(page);
  await wait(2000);

  // ページ6: 本社所在地
  console.log('ページ6: 本社所在地...');
  await fillTextInputs(page, [
    '460-0008',
    '愛知県名古屋市中区栄2-2-2',
    'あいちけんなごやしなかくさかえ',
    '052-111-2222',
    '',  // FAX
    'testflow@example.com',
  ]);
  await clickNext(page);
  await wait(2000);

  // ページ7: 塾（本部）所在地 → スキップ
  console.log('ページ7: 塾（本部）所在地 → スキップ...');
  await clickNext(page);
  await wait(2000);

  // ページ8: 窓口ご担当者情報
  console.log('ページ8: 窓口ご担当者情報...');
  // 性別選択
  await page.evaluate(() => {
    const radios = document.querySelectorAll('[role="radio"]');
    for (const r of radios) {
      if (r.textContent.includes('男')) { r.click(); return; }
    }
    if (radios.length >= 1) radios[0].click();
  });
  await wait(500);
  await fillTextInputs(page, [
    'フロー太郎',
    'フロータロウ',
    '代表',
    'だいひょう',
    '090-1111-2222',
    'testflow@example.com',
  ]);
  await clickNext(page);
  await wait(2000);

  // ページ9: 請求書情報
  console.log('ページ9: 請求書情報...');
  // 送付先選択
  await page.evaluate(() => {
    const radios = document.querySelectorAll('[role="radio"]');
    for (const r of radios) {
      if (r.textContent.includes('本社')) { r.click(); return; }
    }
    if (radios.length >= 1) radios[0].click();
  });
  await wait(500);
  await fillTextInputs(page, [
    'テストフロー塾',
    'テストフロージュク',
  ]);
  await clickNext(page);
  await wait(2000);

  // ページ10: 経理ご担当者情報 → スキップ
  console.log('ページ10: 経理ご担当者情報 → スキップ...');
  await clickNext(page);
  await wait(2000);

  // ページ11: コンテンツ選択
  console.log('ページ11: コンテンツ選択...');
  // eduplus+ → 「体験」を選択
  await page.evaluate(() => {
    const radios = document.querySelectorAll('[role="radio"]');
    for (const r of radios) {
      if (r.textContent.includes('体験')) { r.click(); return; }
    }
  });
  await wait(500);
  await clickNext(page);
  await wait(2000);

  // 協会入会確認 → 「いいえ」
  console.log('協会入会確認 → いいえ...');
  await page.evaluate(() => {
    const radios = document.querySelectorAll('[role="radio"]');
    for (const r of radios) {
      if (r.textContent.includes('いいえ')) { r.click(); return; }
    }
    // 最後のラジオ
    if (radios.length >= 2) radios[radios.length - 1].click();
  });
  await wait(500);
  await clickNext(page);
  await wait(2000);

  // 現在のページを確認
  const finalPage = await page.evaluate(() => document.body.innerText.substring(0, 300));
  console.log('最終ページ: ' + finalPage.substring(0, 150));

  // 送信ボタン（「次へ」ではないボタン）
  console.log('送信...');
  const submitted = await page.evaluate(() => {
    // 全クリック可能要素を確認
    const allBtns = document.querySelectorAll('[role="button"], button, [type="submit"]');
    for (const b of allBtns) {
      const text = b.textContent || b.innerText || '';
      if (text.includes('送信') || text.includes('Submit')) { b.click(); return true; }
    }
    // 「次へ」「戻る」以外のボタンをクリック
    for (const b of allBtns) {
      const text = b.textContent || '';
      if (!text.includes('次へ') && !text.includes('戻る') && !text.includes('クリア') && text.trim().length > 0 && text.trim().length < 10) {
        console.log('クリック: ' + text);
        b.click();
        return true;
      }
    }
    return false;
  });

  if (submitted) {
    await wait(5000);
    console.log('\n=== フォーム送信完了！ ===');
    console.log('GASがスプレッドシートにデータを書き込みます。');
    console.log('webhook_server.jsが30秒以内に検知して処理を開始します。');
    console.log('Telegramで進捗を確認してください。');
  } else {
    console.log('送信ボタンが見つかりませんでした。');
    await page.screenshot({ path: 'test_form_error.png', fullPage: true });
  }

  await wait(10000);
  await browser.close();
}

async function clickNext(page) {
  await page.evaluate(() => {
    const btns = document.querySelectorAll('[role="button"]');
    for (const b of btns) {
      if (b.textContent.includes('次へ')) { b.click(); return; }
    }
  });
}

async function fillTextInputs(page, values) {
  const inputs = await page.$$('input[type="text"], input[type="email"], textarea');
  for (let i = 0; i < Math.min(values.length, inputs.length); i++) {
    if (values[i]) {
      await inputs[i].click({ clickCount: 3 });
      await inputs[i].type(values[i]);
    }
  }
}

main().catch(err => {
  console.error('エラー:', err.message);
  process.exit(1);
});
