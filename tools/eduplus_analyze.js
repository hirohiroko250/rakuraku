const puppeteer = require('puppeteer');
const { EDUPLUS_LOGIN, EDUPLUS_ID, EDUPLUS_PW, validateRequiredEnv } = require('../src/lib/config');
const { wait } = require('../src/lib/browser');

validateRequiredEnv(['EDUPLUS_ID', 'EDUPLUS_PW']);

async function main() {
  const browser = await puppeteer.launch({
    headless: false, defaultViewport: null,
    args: ['--start-maximized', '--new-window'],
  });
  const page = await browser.newPage();

  await page.goto(EDUPLUS_LOGIN, { waitUntil: 'networkidle2', timeout: 30000 });
  await wait(2000);
  await page.type('#ms_index', EDUPLUS_ID);
  await page.type('#ms_pass', EDUPLUS_PW);
  await page.click('#bms_login');
  await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 30000 }).catch(() => {});
  await wait(2000);
  console.log('ログイン成功');

  await page.goto('https://www.eduplus.jp/eduplus/idreg/master/apply_list.aspx', { waitUntil: 'networkidle2', timeout: 30000 });
  await wait(3000);

  // 塾名クリック → ポップアップが新しいページで開く
  console.log('塾名クリック...');
  const [popup] = await Promise.all([
    new Promise(resolve => browser.once('targetcreated', async target => {
      const p = await target.page();
      resolve(p);
    })),
    page.evaluate(() => {
      const tds = document.querySelectorAll('td a');
      for (const a of tds) {
        const text = a.textContent.trim();
        if (text.length > 2 && !text.includes('ページ') && !text.includes('削除') && !text.includes('承認')) {
          a.click(); return;
        }
      }
    }),
  ]);
  await wait(3000);

  console.log('ポップアップURL: ' + popup.url());
  const popupText = await popup.evaluate(() => document.body.innerText);
  console.log('\n--- ポップアップ内容 ---');
  console.log(popupText.substring(0, 1500));

  // ボタン一覧
  const btns = await popup.evaluate(() => {
    return Array.from(document.querySelectorAll('a,button,input[type="button"],input[type="submit"]')).map(el => ({
      text: (el.textContent||el.value||'').trim().substring(0,30),
      name: el.name||'', id: el.id||'',
      href: (el.href||'').substring(0,100),
      onclick: (el.getAttribute('onclick')||'').substring(0,100),
    })).filter(b => b.text);
  });
  console.log('\nボタン:');
  btns.forEach(b => console.log('  "' + b.text + '" name=' + b.name + ' id=' + b.id + ' href=' + b.href));

  // 「塾情報変更」ボタンをクリック
  const editBtn = btns.find(b => b.text.includes('塾情報変更'));
  if (editBtn) {
    console.log('\n塾情報変更クリック: ' + editBtn.text);
    if (editBtn.name) await popup.click('[name="' + editBtn.name + '"]');
    else if (editBtn.id) await popup.click('#' + editBtn.id);
    else await popup.evaluate(t => { document.querySelectorAll('a,button,input').forEach(e => { if ((e.textContent||e.value||'').includes(t)) e.click(); }); }, '塾情報変更');

    await popup.waitForNavigation({ waitUntil: 'networkidle2', timeout: 30000 }).catch(() => {});
    await wait(3000);

    // 新しいページが開くかもしれない
    const allPages = await browser.pages();
    const editPage = allPages[allPages.length - 1];
    console.log('\n変更画面URL: ' + editPage.url());

    // フォーム要素
    const formEls = await editPage.evaluate(() => {
      return Array.from(document.querySelectorAll('input,select,textarea')).map(el => {
        if (!el.name || el.type === 'hidden') return null;
        const tr = el.closest('tr');
        const label = tr ? (tr.querySelector('th')||{}).textContent||'' : '';
        return { type: el.type, name: el.name, label: label.trim().substring(0,40), value: (el.value||'').substring(0,50),
          options: el.tagName==='SELECT' ? Array.from(el.options).slice(0,5).map(o=>o.value+':'+o.text) : [] };
      }).filter(Boolean);
    });
    console.log('\n--- 塾情報変更 フォーム要素 ---');
    formEls.forEach(el => {
      let l = '[' + el.type + '] name="' + el.name + '" label="' + el.label + '"';
      if (el.value) l += ' val="' + el.value + '"';
      if (el.options.length) l += ' opts=[' + el.options.join(', ') + ']';
      console.log(l);
    });

    const editText = await editPage.evaluate(() => document.body.innerText.substring(0, 3000));
    console.log('\n--- 変更画面内容 ---');
    console.log(editText.substring(0, 2000));
  } else {
    console.log('塾情報変更ボタンが見つかりません');
  }

  console.log('\nCtrl+C で終了');
  await new Promise(() => {});
}
main().catch(err => { console.error(err.message); process.exit(1); });
