const puppeteer = require('puppeteer');
const wait = ms => new Promise(r => setTimeout(r, ms));

const RAKURAKU_LOGIN = 'https://www.anyschool.jp/rakuraku_eduplus/k/menu.aspx';
const REGISTER_URL = 'https://www.anyschool.jp/rakuraku_eduplus/k/user_manager.aspx?index=0&dummy=';
const RAKURAKU_ID = process.env.RAKURAKU_ID || 'arima';
const RAKURAKU_PW = process.env.RAKURAKU_PW || 'b87w';

// テストデータ
const TEST = {
  txtKana:         'テストジュク',
  txtName:         'テスト塾',
  txtNameR:        '',
  rblSex:          '1',
  rblCustKind:     '2',
  txtSchool1:      'テスト太郎',
  txtSchool2:      'テストジュク',
  txtSchool3:      'テストタロウ',
  rblGakunen:      '4',
  txtGakunen:      '1',
  txtYYYY:         '1999',
  rblGG:           '4',
  txtYY:           '11',
  txtMM:           '1',
  txtDD:           '1',
  txtPersonKana:   'アリマ',
  txtPersonName:   'テスト塾',
  txtOffice:       '',
  txtPostis:       '460-0008',
  txtAddress:      '愛知県名古屋市中区栄1-1-1',
  txtTel:          '052-000-0000',
  txtFax:          '',
  txtEmergencyTel: '090-0000-0000',
  txtMail1:        'test@example.com',
  txtMail2:        '',
  txtEntryDate:    '2026/03/27',
};

async function main() {
  console.log('=== らくらく自動登録テスト ===\n');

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

  // Step 1: 家族コード設定
  const newFamilyCode = '103524'; // 103523まで使用済み
  // 万の位カット: 103524 → 13524（6桁の2番目の数字を削除）
  const num = parseInt(newFamilyCode);
  const newStudentCode = String(Math.floor(num / 100000) * 10000 + num % 10000);
  console.log('  新しい家族コード: ' + newFamilyCode);
  console.log('  新しい生徒コード: ' + newStudentCode);

  // Step 2: 新規登録画面へ
  console.log('\nStep 2: 新規登録画面へ移動...');
  await page.goto(REGISTER_URL + Date.now(), { waitUntil: 'networkidle2', timeout: 30000 });
  await wait(2000);

  // Step 3: データ入力
  console.log('\nStep 3: データ入力中...');

  // 家族コード・生徒コード
  await setField(page, 'txtManCode', newFamilyCode);
  await setField(page, 'txtUserCode', newStudentCode);

  // パスワード（生徒コードの下4桁）
  const password = newStudentCode.slice(-4);
  await setField(page, 'txtPass1', password);
  await setField(page, 'txtPass2', password);

  // テキストフィールド
  const textFields = [
    'txtKana', 'txtName', 'txtNameR', 'txtSchool1', 'txtSchool2', 'txtSchool3',
    'txtGakunen', 'txtYYYY', 'txtYY', 'txtMM', 'txtDD',
    'txtPersonKana', 'txtPersonName', 'txtOffice',
    'txtPostis', 'txtAddress', 'txtTel', 'txtFax', 'txtEmergencyTel',
    'txtMail1', 'txtMail2', 'txtEntryDate',
  ];

  for (const field of textFields) {
    const value = TEST[field];
    if (value) await setField(page, field, value);
  }

  // ラジオボタン
  await setRadio(page, 'rblSex', TEST.rblSex);
  await setRadio(page, 'rblCustKind', TEST.rblCustKind);
  await setRadio(page, 'rblGakunen', TEST.rblGakunen);
  await setRadio(page, 'rblGG', TEST.rblGG);

  // ユーザー種別ドロップダウン（生徒=10）
  await page.evaluate(() => {
    const el = document.querySelector('[name="FRM$CPH$ddlUserType"]');
    if (el) {
      // 「生徒」のoptionを探す
      for (const opt of el.options) {
        if (opt.text.includes('生徒') || opt.value === '10') {
          el.value = opt.value;
          el.dispatchEvent(new Event('change', { bubbles: true }));
          break;
        }
      }
    }
  });
  console.log('  OK: ユーザー種別 = 生徒');

  await wait(1000);
  await page.screenshot({ path: 'rakuraku_test_input.png', fullPage: true });
  console.log('\nスクリーンショット保存: rakuraku_test_input.png');

  // Step 4: 登録ボタンクリック
  console.log('\nStep 4: 登録ボタンをクリック...');
  try {
    // ダイアログ（確認メッセージ）を自動承認
    page.on('dialog', async dialog => {
      console.log('  ダイアログ: ' + dialog.message());
      await dialog.accept();
    });

    await page.click('[name="FRM$CPH$btnUpd"]');
    await wait(5000);

    const afterUrl = page.url();
    console.log('登録後URL: ' + afterUrl);

    // 登録後の家族コード・生徒コードを確認
    const codes = await page.evaluate(() => {
      const manCode = document.querySelector('[name="FRM$CPH$txtManCode"]');
      const userCode = document.querySelector('[name="FRM$CPH$txtUserCode"]');
      const loginId = document.querySelector('[name*="LoginId"], [name*="loginid"]');
      return {
        familyCode: manCode ? manCode.value : '',
        studentCode: userCode ? userCode.value : '',
        loginId: loginId ? loginId.value : '',
      };
    });

    // エラーチェック
    const bodyText = await page.evaluate(() => document.body.innerText.substring(0, 1000));
    const hasError = bodyText.includes('エラー') || bodyText.includes('error') || bodyText.includes('失敗');

    if (hasError) {
      console.log('\n*** エラー検出 ***');
      console.log(bodyText.substring(0, 500));
      await page.screenshot({ path: 'rakuraku_error.png', fullPage: true });
      console.log('エクセルアップロード方式に切り替えが必要です。');
    } else {
      console.log('\n=== 登録成功！ ===');
      console.log('家族コード: ' + codes.familyCode);
      console.log('生徒コード: ' + codes.studentCode);
    }
  } catch (e) {
    console.log('登録エラー: ' + e.message);
    await page.screenshot({ path: 'rakuraku_error.png', fullPage: true });
  }

  console.log('\nブラウザで結果を確認してください。Ctrl+C で終了');
  await new Promise(() => {});
}

async function setField(page, fieldName, value) {
  const fullName = 'FRM$CPH$' + fieldName;
  const result = await page.evaluate((name, val) => {
    const el = document.querySelector('[name="' + name + '"]');
    if (el) {
      el.value = val;
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    }
    return false;
  }, fullName, value);
  if (result) {
    console.log('  OK: ' + fieldName + ' = "' + value + '"');
  } else {
    console.log('  NG: ' + fieldName + ' (要素なし)');
  }
}

async function setRadio(page, radioName, value) {
  const fullName = 'FRM$CPH$' + radioName;
  await page.evaluate((name, val) => {
    const el = document.querySelector('[name="' + name + '"][value="' + val + '"]');
    if (el) el.click();
  }, fullName, value);
  console.log('  OK: ' + radioName + ' = ' + value);
}

main().catch(err => {
  console.error('致命的エラー:', err.message);
  process.exit(1);
});
