const puppeteer = require('puppeteer');
const wait = ms => new Promise(r => setTimeout(r, ms));

const RAKURAKU_LOGIN = 'https://www.anyschool.jp/rakuraku_eduplus/k/menu.aspx';
const RAKURAKU_ID = process.env.RAKURAKU_ID || 'arima';
const RAKURAKU_PW = process.env.RAKURAKU_PW || 'b87w';

async function main() {
  console.log('=== 家族コード最大値の特定 ===\n');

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

  // まず102195のクリップアカデミーのデータが無事か確認
  console.log('102195（クリップアカデミー）のデータ確認...');
  await page.goto('https://www.anyschool.jp/rakuraku_eduplus/k/user_manager.aspx?index=27965&dummy=' + Date.now(), { waitUntil: 'networkidle2', timeout: 30000 });
  await wait(2000);

  const clipData = await page.evaluate(() => {
    const getName = (name) => {
      const el = document.querySelector('[name="' + name + '"]');
      return el ? el.value : '';
    };
    return {
      familyCode: getName('FRM$CPH$txtManCode'),
      name: getName('FRM$CPH$txtName'),
      kana: getName('FRM$CPH$txtKana'),
      address: getName('FRM$CPH$txtAddress'),
      tel: getName('FRM$CPH$txtTel'),
    };
  });
  console.log('  家族コード: ' + clipData.familyCode);
  console.log('  名前: ' + clipData.name);
  console.log('  フリガナ: ' + clipData.kana);
  console.log('  住所: ' + clipData.address);
  console.log('  TEL: ' + clipData.tel);

  if (clipData.name.includes('テスト')) {
    console.log('\n*** 警告: クリップアカデミーのデータが上書きされた可能性があります！ ***');
  } else {
    console.log('\nクリップアカデミーのデータは無事です。');
  }

  // ユーザー一覧から全ユーザーの家族コードを取得
  console.log('\n全ユーザーの家族コードをスキャン中...');
  await page.evaluate(() => moveToUserList());
  await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 30000 });
  await wait(2000);

  // 全詳細リンクのindexを取得
  const allIndexes = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('a'))
      .filter(a => a.href.includes('user_manager'))
      .map(a => {
        const match = a.href.match(/index=(\d+)/);
        return match ? parseInt(match[1]) : null;
      })
      .filter(n => n !== null);
  });

  console.log('  ユーザー数: ' + allIndexes.length);
  const maxIndex = Math.max(...allIndexes);
  console.log('  最大index: ' + maxIndex);

  // 最大indexのユーザーの家族コードを確認
  console.log('\n最大indexのユーザー詳細を確認...');
  await page.goto('https://www.anyschool.jp/rakuraku_eduplus/k/user_manager.aspx?index=' + maxIndex + '&dummy=' + Date.now(), { waitUntil: 'networkidle2', timeout: 30000 });
  await wait(2000);

  const maxUser = await page.evaluate(() => {
    const getName = (name) => {
      const el = document.querySelector('[name="' + name + '"]');
      return el ? el.value : '';
    };
    return {
      familyCode: getName('FRM$CPH$txtManCode'),
      userCode: getName('FRM$CPH$txtUserCode'),
      name: getName('FRM$CPH$txtName'),
    };
  });
  console.log('  家族コード: ' + maxUser.familyCode);
  console.log('  生徒コード: ' + maxUser.userCode);
  console.log('  名前: ' + maxUser.name);

  // 数個のユーザーをサンプリングして最大家族コードを特定
  console.log('\nサンプリングで最大家族コードを特定...');
  const sampleIndexes = allIndexes.sort((a, b) => b - a).slice(0, 20); // 上位20件
  let maxFamilyCode = 0;

  for (const idx of sampleIndexes) {
    await page.goto('https://www.anyschool.jp/rakuraku_eduplus/k/user_manager.aspx?index=' + idx + '&dummy=' + Date.now(), { waitUntil: 'networkidle2', timeout: 30000 });
    await wait(500);
    const code = await page.evaluate(() => {
      const el = document.querySelector('[name="FRM$CPH$txtManCode"]');
      return el ? parseInt(el.value) || 0 : 0;
    });
    if (code > maxFamilyCode) {
      maxFamilyCode = code;
      const name = await page.evaluate(() => {
        const el = document.querySelector('[name="FRM$CPH$txtName"]');
        return el ? el.value : '';
      });
      console.log('  index=' + idx + ' 家族コード=' + code + ' (' + name + ')');
    }
  }

  console.log('\n=== 結果 ===');
  console.log('最大家族コード: ' + maxFamilyCode);
  console.log('次に使用すべき家族コード: ' + (maxFamilyCode + 1));

  await browser.close();
}

main().catch(err => {
  console.error('エラー:', err.message);
  process.exit(1);
});
