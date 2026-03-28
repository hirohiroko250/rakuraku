/**
 * マイページ Web App
 * 塾ユーザーが自分の契約状況を一括確認し、各サービスにワンクリックログインできる
 */

// マイページ用シート名
var MYPAGE_SHEET = 'マイページユーザー';

/**
 * マイページ用シートを作成（setupAllから呼び出し）
 */
function setupMypageSheet() {
  var ssId = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  var ss = SpreadsheetApp.openById(ssId);

  var sheet = ss.getSheetByName(MYPAGE_SHEET);
  if (!sheet) {
    sheet = ss.insertSheet(MYPAGE_SHEET);
  }

  var headers = [
    'マイページID', 'マイページPW', '塾名', '家族コード',
    'eduplus_status', 'eduplus_id', 'eduplus_pw', 'eduplus_pack',
    'sokudoku_status', 'sokudoku_id', 'sokudoku_pw',
    'anpro_status', 'anpro_id', 'anpro_pw', 'anpro_courses',
    'bv_status',
    'soroban_status', 'bimoji_status', 'fudekko_status',
    'sansu_status', 'shikouryoku_status', 'youji_status',
    'shogi_status', 'gakuryoku_status',
    '登録日', '最終更新日'
  ];

  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  sheet.getRange(1, 1, 1, headers.length)
    .setBackground('#4a148c').setFontColor('#ffffff').setFontWeight('bold');
  sheet.setFrozenRows(1);

  Logger.log('マイページユーザーシート作成完了');
}

/**
 * マイページユーザーを登録/更新
 */
function registerMypageUser(data) {
  var ssId = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  var ss = SpreadsheetApp.openById(ssId);
  var sheet = ss.getSheetByName(MYPAGE_SHEET);
  if (!sheet) { setupMypageSheet(); sheet = ss.getSheetByName(MYPAGE_SHEET); }

  // 既存ユーザーを検索
  var allData = sheet.getDataRange().getValues();
  var existingRow = -1;
  for (var i = 1; i < allData.length; i++) {
    if (String(allData[i][3]) === String(data.familyCode)) {
      existingRow = i + 1;
      break;
    }
  }

  var mypageId = data.familyCode;
  var mypagePw = data.password || generatePassword_();
  var now = Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyy/MM/dd HH:mm');

  if (existingRow > 0) {
    // 更新
    var row = allData[existingRow - 1];
    mypagePw = row[1] || mypagePw; // 既存PWを維持

    if (data.eduplusId) { sheet.getRange(existingRow, 5).setValue(data.eduplusStatus || '契約中'); sheet.getRange(existingRow, 6).setValue(data.eduplusId); sheet.getRange(existingRow, 7).setValue(data.eduplusPw); sheet.getRange(existingRow, 8).setValue(data.eduplusPack || ''); }
    if (data.sokudokuId) { sheet.getRange(existingRow, 9).setValue(data.sokudokuStatus || '契約中'); sheet.getRange(existingRow, 10).setValue(data.sokudokuId); sheet.getRange(existingRow, 11).setValue(data.sokudokuPw); }
    if (data.anproId) { sheet.getRange(existingRow, 12).setValue(data.anproStatus || '契約中'); sheet.getRange(existingRow, 13).setValue(data.anproId); sheet.getRange(existingRow, 14).setValue(data.anproPw); sheet.getRange(existingRow, 15).setValue(data.anproCourses || ''); }

    sheet.getRange(existingRow, headers_().indexOf('最終更新日') + 1).setValue(now);
    return { mypageId: mypageId, mypagePw: mypagePw, isNew: false };
  } else {
    // 新規
    sheet.appendRow([
      mypageId, mypagePw, data.jukuName || '', data.familyCode || '',
      data.eduplusStatus || '未契約', data.eduplusId || '', data.eduplusPw || '', data.eduplusPack || '',
      data.sokudokuStatus || '未契約', data.sokudokuId || '', data.sokudokuPw || '',
      data.anproStatus || '未契約', data.anproId || '', data.anproPw || '', data.anproCourses || '',
      data.bvStatus || '未契約',
      data.sorobanStatus || '未契約', data.bimojiStatus || '未契約', data.fudekkoStatus || '未契約',
      data.sansuStatus || '未契約', data.shikouryokuStatus || '未契約', data.youjiStatus || '未契約',
      data.shogiStatus || '未契約', data.gakuryokuStatus || '未契約',
      now, now
    ]);
    return { mypageId: mypageId, mypagePw: mypagePw, isNew: true };
  }
}

function headers_() {
  return ['マイページID', 'マイページPW', '塾名', '家族コード',
    'eduplus_status', 'eduplus_id', 'eduplus_pw', 'eduplus_pack',
    'sokudoku_status', 'sokudoku_id', 'sokudoku_pw',
    'anpro_status', 'anpro_id', 'anpro_pw', 'anpro_courses',
    'bv_status',
    'soroban_status', 'bimoji_status', 'fudekko_status',
    'sansu_status', 'shikouryoku_status', 'youji_status',
    'shogi_status', 'gakuryoku_status',
    '登録日', '最終更新日'];
}

function generatePassword_() {
  var chars = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  var pw = '';
  for (var i = 0; i < 8; i++) pw += chars.charAt(Math.floor(Math.random() * chars.length));
  return pw;
}

/**
 * マイページ ログイン認証
 */
function authenticateMypage(id, pw) {
  var ssId = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  var ss = SpreadsheetApp.openById(ssId);
  var sheet = ss.getSheetByName(MYPAGE_SHEET);
  if (!sheet) return null;

  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(id) && String(data[i][1]) === String(pw)) {
      return {
        mypageId: data[i][0],
        jukuName: data[i][2],
        familyCode: data[i][3],
        eduplus: { status: data[i][4] || '未契約', id: data[i][5], pw: data[i][6], pack: data[i][7] },
        sokudoku: { status: data[i][8] || '未契約', id: data[i][9], pw: data[i][10] },
        anpro: { status: data[i][11] || '未契約', id: data[i][12], pw: data[i][13], courses: data[i][14] },
        bv: { status: data[i][15] || '未契約' },
        soroban: { status: data[i][16] || '未契約' },
        bimoji: { status: data[i][17] || '未契約' },
        fudekko: { status: data[i][18] || '未契約' },
        sansu: { status: data[i][19] || '未契約' },
        shikouryoku: { status: data[i][20] || '未契約' },
        youji: { status: data[i][21] || '未契約' },
        shogi: { status: data[i][22] || '未契約' },
        gakuryoku: { status: data[i][23] || '未契約' },
      };
    }
  }
  return null;
}

/**
 * Web App エントリポイント
 */
function doGetMypage(e) {
  var page = (e && e.parameter && e.parameter.page) || 'login';

  if (page === 'login') {
    return HtmlService.createHtmlOutput(getMypageLoginHtml())
      .setTitle('名大SKY マイページ').setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  }
  if (page === 'autologin') {
    return HtmlService.createHtmlOutput(getAutoLoginHtml(e.parameter))
      .setTitle('ログイン中...').setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  }

  return HtmlService.createHtmlOutput('<p>ページが見つかりません</p>');
}

/**
 * ログイン処理（クライアントから呼び出し）
 */
function mypageLogin(id, pw) {
  return authenticateMypage(id, pw);
}

/**
 * マイページ ログインHTML
 */
function getMypageLoginHtml() {
  var contractFormUrl = PropertiesService.getScriptProperties().getProperty('CONTRACT_FORM_URL') || '#';
  var trialFormUrl = PropertiesService.getScriptProperties().getProperty('TRIAL_FORM_URL') || '#';
  var webAppUrl = ScriptApp.getService().getUrl();

  return '<!DOCTYPE html>' +
  '<html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
  '<title>名大SKY マイページ</title>' +
  '<style>' +
  '* { box-sizing: border-box; margin: 0; padding: 0; }' +
  'body { font-family: "Noto Sans JP", "Hiragino Sans", sans-serif; background: #f5f5f5; }' +
  '.header { background: linear-gradient(135deg, #512da8, #7c4dff); color: #fff; padding: 20px; text-align: center; }' +
  '.header h1 { font-size: 22px; }' +
  '.container { max-width: 800px; margin: 0 auto; padding: 20px; }' +
  '.login-box { background: #fff; border-radius: 12px; padding: 40px; margin-top: 30px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }' +
  '.login-box h2 { text-align: center; margin-bottom: 24px; color: #333; }' +
  '.form-group { margin-bottom: 16px; }' +
  '.form-group label { display: block; font-size: 14px; margin-bottom: 4px; color: #555; }' +
  '.form-group input { width: 100%; padding: 12px; border: 1px solid #ddd; border-radius: 8px; font-size: 16px; }' +
  '.btn { width: 100%; padding: 14px; background: #512da8; color: #fff; border: none; border-radius: 8px; font-size: 16px; cursor: pointer; margin-top: 8px; }' +
  '.btn:hover { background: #7c4dff; }' +
  '.error { color: #d32f2f; text-align: center; margin-top: 12px; display: none; }' +
  '.dashboard { display: none; }' +
  '.juku-name { font-size: 18px; color: #512da8; margin-bottom: 20px; }' +
  '.content-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 16px; }' +
  '.card { background: #fff; border-radius: 12px; padding: 20px; box-shadow: 0 2px 8px rgba(0,0,0,0.08); text-align: center; }' +
  '.card h3 { font-size: 15px; margin-bottom: 8px; color: #333; }' +
  '.status { display: inline-block; padding: 4px 12px; border-radius: 20px; font-size: 13px; font-weight: bold; margin-bottom: 12px; }' +
  '.status-active { background: #e8f5e9; color: #2e7d32; }' +
  '.status-trial { background: #fff3e0; color: #e65100; }' +
  '.status-none { background: #f5f5f5; color: #9e9e9e; }' +
  '.card-btn { display: inline-block; padding: 10px 20px; border-radius: 8px; text-decoration: none; font-size: 14px; font-weight: bold; }' +
  '.card-btn-login { background: #512da8; color: #fff; }' +
  '.card-btn-login:hover { background: #7c4dff; }' +
  '.card-btn-apply { background: #ff9800; color: #fff; }' +
  '.card-btn-apply:hover { background: #ffa726; }' +
  '.logout { text-align: right; margin-bottom: 16px; }' +
  '.logout a { color: #999; font-size: 13px; cursor: pointer; }' +
  '</style></head><body>' +

  '<div class="header"><h1>名大SKY マイページ</h1></div>' +
  '<div class="container">' +

  '<!-- ログイン画面 -->' +
  '<div id="loginSection" class="login-box">' +
  '<h2>ログイン</h2>' +
  '<div class="form-group"><label>マイページID</label><input type="text" id="loginId"></div>' +
  '<div class="form-group"><label>パスワード</label><input type="password" id="loginPw"></div>' +
  '<button class="btn" onclick="doLogin()">ログイン</button>' +
  '<p class="error" id="loginError">IDまたはパスワードが間違っています</p>' +
  '</div>' +

  '<!-- ダッシュボード -->' +
  '<div id="dashboard" class="dashboard">' +
  '<div class="logout"><a onclick="doLogout()">ログアウト</a></div>' +
  '<p class="juku-name" id="jukuNameDisplay"></p>' +
  '<div class="content-grid" id="contentGrid"></div>' +
  '</div>' +

  '</div>' +

  '<script>' +
  'var webAppUrl = "' + webAppUrl + '";' +
  'var contractFormUrl = "' + contractFormUrl + '";' +
  'var trialFormUrl = "' + trialFormUrl + '";' +
  'var userData = null;' +

  'function doLogin() {' +
  '  var id = document.getElementById("loginId").value;' +
  '  var pw = document.getElementById("loginPw").value;' +
  '  google.script.run.withSuccessHandler(function(data) {' +
  '    if (data) { userData = data; showDashboard(); }' +
  '    else { document.getElementById("loginError").style.display = "block"; }' +
  '  }).mypageLogin(id, pw);' +
  '}' +

  'function doLogout() {' +
  '  userData = null;' +
  '  document.getElementById("loginSection").style.display = "block";' +
  '  document.getElementById("dashboard").style.display = "none";' +
  '}' +

  'function showDashboard() {' +
  '  document.getElementById("loginSection").style.display = "none";' +
  '  document.getElementById("dashboard").style.display = "block";' +
  '  document.getElementById("jukuNameDisplay").textContent = userData.jukuName + " 様";' +
  '  renderCards();' +
  '}' +

  'var contents = [' +
  '  { key: "eduplus", name: "eduplus+", loginUrl: "https://www.eduplus.jp/eduplus/idreg/juku/juku_login.aspx", idField: "jid", pwField: "jpw" },' +
  '  { key: "sokudoku", name: "100万人の速読", loginUrl: "https://new.100mil-sokudoku.com/", idField: "INPUT_LOGIN_ID", pwField: "M_LOGIN.PASS" },' +
  '  { key: "anpro", name: "プログラミング", loginUrl: "https://anpro.jp/", idField: "INPUT_LOGIN_ID", pwField: "M_LOGIN.PASS" },' +
  '  { key: "bv", name: "BUNRI VICTORY" },' +
  '  { key: "soroban", name: "そろばん教室" },' +
  '  { key: "bimoji", name: "美文字キッズ教室" },' +
  '  { key: "fudekko", name: "習字の筆っこ" },' +
  '  { key: "sansu", name: "算数・国語・英語教室" },' +
  '  { key: "shikouryoku", name: "思考力教材" },' +
  '  { key: "youji", name: "幼児教育・右脳開発教材" },' +
  '  { key: "shogi", name: "スマイル将棋" },' +
  '  { key: "gakuryoku", name: "全国学力向上テスト" },' +
  '];' +

  'function renderCards() {' +
  '  var grid = document.getElementById("contentGrid");' +
  '  grid.innerHTML = "";' +
  '  contents.forEach(function(c) {' +
  '    var info = userData[c.key] || { status: "未契約" };' +
  '    var status = info.status || "未契約";' +
  '    var isActive = status === "契約中" || status === "本入会";' +
  '    var isTrial = status === "体験中" || status === "体験";' +
  '    var statusClass = isActive ? "status-active" : (isTrial ? "status-trial" : "status-none");' +
  '    var statusText = isActive ? "契約中" : (isTrial ? "体験中" : "未契約");' +
  '    var btnHtml = "";' +
  '    if ((isActive || isTrial) && c.loginUrl && info.id) {' +
  '      btnHtml = \'<a class="card-btn card-btn-login" href="javascript:void(0)" onclick="autoLogin(\\\'\' + c.key + \'\\\')">ログイン</a>\';' +
  '    } else if (!isActive && !isTrial) {' +
  '      btnHtml = \'<a class="card-btn card-btn-apply" href="\' + contractFormUrl + \'" target="_blank">申込む</a>\';' +
  '    }' +
  '    var packInfo = (c.key === "eduplus" && info.pack) ? "<br><small>" + info.pack + "</small>" : "";' +
  '    var courseInfo = (c.key === "anpro" && info.courses) ? "<br><small>" + info.courses + "</small>" : "";' +
  '    grid.innerHTML += \'<div class="card"><h3>\' + c.name + packInfo + courseInfo + \'</h3><div class="status \' + statusClass + \'">\' + statusText + \'</div><br>\' + btnHtml + \'</div>\';' +
  '  });' +
  '}' +

  'function autoLogin(key) {' +
  '  var c = contents.find(function(x) { return x.key === key; });' +
  '  var info = userData[key];' +
  '  if (!c || !c.loginUrl || !info || !info.id) return;' +
  '  var loginId = info.id + "00000";' +
  '  var loginPw = info.pw || "";' +
  '  var form = document.createElement("form");' +
  '  form.method = "POST";' +
  '  form.action = c.loginUrl;' +
  '  form.target = "_blank";' +
  '  var inp1 = document.createElement("input"); inp1.type="hidden"; inp1.name=c.idField; inp1.value=loginId; form.appendChild(inp1);' +
  '  var inp2 = document.createElement("input"); inp2.type="hidden"; inp2.name=c.pwField; inp2.value=loginPw; form.appendChild(inp2);' +
  '  document.body.appendChild(form);' +
  '  form.submit();' +
  '  document.body.removeChild(form);' +
  '}' +
  '</script>' +
  '</body></html>';
}

/**
 * テスト: マイページユーザー登録
 */
function testRegisterMypageUser() {
  setupMypageSheet();
  var result = registerMypageUser({
    familyCode: '103524',
    jukuName: 'さくら学習塾',
    password: 'sakura2026',
    eduplusStatus: '契約中', eduplusId: '103524', eduplusPw: 'testpw', eduplusPack: 'フルパック',
    sokudokuStatus: '契約中', sokudokuId: '103524', sokudokuPw: '3524',
    anproStatus: '契約中', anproId: '103524', anproPw: '3524', anproCourses: 'マイクラコース',
  });
  Logger.log('マイページ登録: ' + JSON.stringify(result));
}
