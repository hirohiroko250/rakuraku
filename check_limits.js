const puppeteer = require('puppeteer');
const wait = ms => new Promise(r => setTimeout(r, ms));

const RAKURAKU_LOGIN = 'https://www.anyschool.jp/rakuraku_eduplus/k/menu.aspx';
const REGISTER_URL = 'https://www.anyschool.jp/rakuraku_eduplus/k/user_manager.aspx?index=0&dummy=';
const RAKURAKU_ID = process.env.RAKURAKU_ID || 'arima';
const RAKURAKU_PW = process.env.RAKURAKU_PW || 'b87w';

async function main() {
  console.log('=== らくらくフィールド文字数制限チェック ===\n');

  const browser = await puppeteer.launch({
    headless: true,
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  });

  const page = await browser.newPage();

  await page.goto(RAKURAKU_LOGIN, { waitUntil: 'networkidle2', timeout: 30000 });
  await page.type('input[type="text"]', RAKURAKU_ID);
  await page.type('input[type="password"]', RAKURAKU_PW);
  await page.click('input[type="image"], input[type="submit"]');
  await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 30000 });

  await page.goto(REGISTER_URL + Date.now(), { waitUntil: 'networkidle2', timeout: 30000 });
  await wait(2000);

  const fields = await page.evaluate(() => {
    const result = [];
    document.querySelectorAll('input[type="text"], textarea').forEach(el => {
      if (!el.name || el.name.includes('__')) return;
      const shortName = el.name.replace('FRM$CPH$', '');
      result.push({
        name: shortName,
        maxLength: el.maxLength > 0 && el.maxLength < 10000 ? el.maxLength : null,
        size: el.size || null,
      });
    });
    return result;
  });

  console.log('フィールド名                    | maxLength | size');
  console.log('-------------------------------|-----------|------');
  fields.forEach(f => {
    const name = f.name.padEnd(31);
    const ml = f.maxLength ? String(f.maxLength).padStart(9) : '    未設定';
    const sz = f.size ? String(f.size).padStart(4) : '   -';
    console.log(`${name}| ${ml} | ${sz}`);
  });

  await browser.close();
}

main();
