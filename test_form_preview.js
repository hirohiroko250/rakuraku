const puppeteer = require('puppeteer');
const wait = ms => new Promise(r => setTimeout(r, ms));

const FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSfh2gjHGD4Iq7mKkkQ0oqPDpkAEMF3Xl6U6Kdipmva1pRV-FA/viewform';

async function main() {
  const browser = await puppeteer.launch({
    headless: false, defaultViewport: null,
    args: ['--start-maximized', '--new-window'],
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  });
  const page = await browser.newPage();
  await page.goto(FORM_URL, { waitUntil: 'networkidle2', timeout: 30000 });
  await wait(3000);

  const emailInput = await page.$('input[type="email"]');
  if (emailInput) await emailInput.type('test@example.com');
  await wait(300);

  // ページ1: はじめてお問い合わせ
  await page.evaluate(() => {
    for (const o of document.querySelectorAll('[role="option"],[role="radio"],[data-value]'))
      if ((o.getAttribute('data-value')||o.textContent||'').includes('はじめて')) { o.click(); return; }
    for (const l of document.querySelectorAll('label,span'))
      if (l.textContent.includes('はじめて')) { l.click(); return; }
  });
  await wait(300);
  await clickNext(page); await wait(2000);

  // ページ3: 塾情報
  await fillText(page, ['テスト塾', 'テストジュク']);
  await page.evaluate(() => { const r = document.querySelectorAll('[role="radio"]'); if(r[0]) r[0].click(); });
  await wait(300); await clickNext(page); await wait(2000);

  // ページ4: 代表者
  await fillText(page, ['テスト太郎', 'テストタロウ', '塾長', 'じゅくちょう']);
  await clickNext(page); await wait(2000);

  // ページ5: 本社所在地
  await fillText(page, ['460-0001', '愛知県名古屋市1-1', 'あいち', '052-000-0001', '', 'test@example.com']);
  await clickNext(page); await wait(2000);

  // ページ6: 塾本部→スキップ
  await clickNext(page); await wait(2000);

  // ページ7: 窓口
  await page.evaluate(() => { const r = document.querySelectorAll('[role="radio"]'); if(r[0]) r[0].click(); });
  await wait(300);
  await fillText(page, ['テスト太郎', 'テストタロウ', '塾長', 'じゅくちょう', '090-0000-0001', 'test@example.com']);
  await clickNext(page); await wait(2000);

  // ページ8: 請求書
  await page.evaluate(() => { const r = document.querySelectorAll('[role="radio"]'); if(r[0]) r[0].click(); });
  await wait(300);
  await fillText(page, ['テスト塾', 'テストジュク']);
  await clickNext(page); await wait(2000);

  // ページ9: 経理→スキップ
  await clickNext(page); await wait(2000);

  // コンテンツ選択ページに到着
  console.log('コンテンツ選択ページに到着。ブラウザで確認してください。');
  await new Promise(() => {});
}

async function clickNext(page) {
  await page.evaluate(() => {
    for (const b of document.querySelectorAll('[role="button"]'))
      if (b.textContent.includes('次へ')) { b.click(); return; }
  });
}
async function fillText(page, vals) {
  const inputs = await page.$$('input[type="text"],input[type="email"],textarea');
  for (let i = 0; i < Math.min(vals.length, inputs.length); i++)
    if (vals[i]) { await inputs[i].click({clickCount:3}); await inputs[i].type(vals[i]); }
}

main().catch(e => { console.error(e.message); process.exit(1); });
