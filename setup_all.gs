/**
 * Web App: GETリクエスト
 */
function doGet(e) {
  return HtmlService.createHtmlOutput('<h1>テスト</h1><p>Web Appは動作しています</p>');
}

/**
 * Web App: POSTリクエスト（スプレッドシート書き込み用）
 */
function doPost(e) {
  var data = JSON.parse(e.postData.contents);
  var ssId = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  var ss = SpreadsheetApp.openById(ssId);

  if (data.action === 'update') {
    var sheet = ss.getSheetByName(data.sheet);
    if (sheet) {
      sheet.getRange(data.cell).setValue(data.value);
      return ContentService.createTextOutput(JSON.stringify({ status: 'ok' })).setMimeType(ContentService.MimeType.JSON);
    }
  }

  if (data.action === 'mypage_login') {
    var result = authenticateMypage(data.id, data.pw);
    return ContentService.createTextOutput(JSON.stringify({ status: result ? 'ok' : 'error', data: result })).setMimeType(ContentService.MimeType.JSON);
  }

  if (data.action === 'read') {
    var sheet = ss.getSheetByName(data.sheet);
    if (sheet) {
      var values = sheet.getDataRange().getValues();
      return ContentService.createTextOutput(JSON.stringify({ status: 'ok', ssId: ssId, sheetName: data.sheet, rows: values.length, data: values })).setMimeType(ContentService.MimeType.JSON);
    }
    return ContentService.createTextOutput(JSON.stringify({ status: 'error', message: 'sheet not found: ' + data.sheet, ssId: ssId })).setMimeType(ContentService.MimeType.JSON);
  }

  return ContentService.createTextOutput(JSON.stringify({ status: 'error', message: 'unknown action' })).setMimeType(ContentService.MimeType.JSON);
}

/**
 * 全セットアップを一括実行（2フォーム版）
 */
function setupAll() {
  Logger.log('====== セットアップ開始 ======');
  Logger.log('');

  // Step 1: フォーム生成（正式契約 + 体験）
  Logger.log('--- Step 1a: 正式契約フォーム生成 ---');
  var contractForm = createContractForm();
  Logger.log('');

  Logger.log('--- Step 1b: 体験フォーム生成 ---');
  var trialForm = createTrialForm();
  var form = contractForm; // 互換性のため
  Logger.log('');

  // Step 2: スプレッドシート作成
  Logger.log('--- Step 2: スプレッドシート作成 ---');
  var ss = setupSpreadsheet();
  Logger.log('');

  // Step 3: トリガー設定
  Logger.log('--- Step 3: トリガー設定 ---');
  setupFormTrigger();
  Logger.log('');

  Logger.log('====== 全セットアップ完了 ======');

  // Step 3b: 体験フォームのトリガー設定
  Logger.log('--- Step 3b: 体験フォームトリガー設定 ---');
  setupTrialFormTrigger();
  Logger.log('');

  var result = '====== セットアップ完了 ======\n\n';
  result += '【正式契約フォーム】\n';
  result += '編集URL: ' + contractForm.getEditUrl() + '\n';
  result += '回答URL: ' + contractForm.getPublishedUrl() + '\n\n';
  result += '【体験フォーム】\n';
  result += '編集URL: ' + trialForm.getEditUrl() + '\n';
  result += '回答URL: ' + trialForm.getPublishedUrl() + '\n\n';
  result += 'スプレッドシートURL: ' + ss.getUrl() + '\n';

  Logger.log(result);
  return result;
}

/**
 * スプレッドシートIDを手動で修正
 */
/**
 * 不要なスプレッドシート・フォームを削除
 */
function cleanupDriveFiles() {
  // 現在使用中のID
  var currentSSId = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  var currentContractFormId = PropertiesService.getScriptProperties().getProperty('CONTRACT_FORM_ID');
  var currentTrialFormId = PropertiesService.getScriptProperties().getProperty('TRIAL_FORM_ID');

  Logger.log('現在使用中:');
  Logger.log('  SS: ' + currentSSId);
  Logger.log('  契約フォーム: ' + currentContractFormId);
  Logger.log('  体験フォーム: ' + currentTrialFormId);

  // 「コンテンツ総合申込」を含むファイルを検索
  var files = DriveApp.searchFiles('title contains "コンテンツ総合申込" or title contains "名大SKY コンテンツ"');
  var deleted = 0;
  while (files.hasNext()) {
    var file = files.next();
    var id = file.getId();
    if (id !== currentSSId && id !== currentContractFormId && id !== currentTrialFormId) {
      Logger.log('削除: ' + file.getName() + ' (' + id + ')');
      file.setTrashed(true);
      deleted++;
    } else {
      Logger.log('保持: ' + file.getName() + ' (' + id + ')');
    }
  }

  // 旧フォーム（「らくらく登録用」等）も検索
  var oldFiles = DriveApp.searchFiles('title contains "らくらく登録用"');
  while (oldFiles.hasNext()) {
    var file = oldFiles.next();
    Logger.log('削除(旧): ' + file.getName() + ' (' + file.getId() + ')');
    file.setTrashed(true);
    deleted++;
  }

  Logger.log('\n' + deleted + '件のファイルをゴミ箱に移動しました');
}

function fixSpreadsheetId() {
  PropertiesService.getScriptProperties().setProperty('SPREADSHEET_ID', '1QPkrGT_cNe49ugEfSZ_oc5PWOXSqD8JNSBw6uM6jIXM');
  Logger.log('SPREADSHEET_ID を 1QPkrGT_cNe49ugEfSZ_oc5PWOXSqD8JNSBw6uM6jIXM に設定しました');

  // さくら学習塾のステータスを「要登録」に戻す
  var ss = SpreadsheetApp.openById('1QPkrGT_cNe49ugEfSZ_oc5PWOXSqD8JNSBw6uM6jIXM');
  var sheet = ss.getSheetByName('らくらく登録用');
  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (data[i][3] === 'さくら学習塾') {
      sheet.getRange(i + 1, 1).setValue('要登録');
      Logger.log('行' + (i + 1) + ': さくら学習塾のステータスを「要登録」に戻しました');
    }
  }
}

/**
 * 全シートのGIDを出力
 */
function listSheetGids() {
  var ssId = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  var ss = SpreadsheetApp.openById(ssId);
  var sheets = ss.getSheets();
  for (var i = 0; i < sheets.length; i++) {
    Logger.log(sheets[i].getName() + ': gid=' + sheets[i].getSheetId());
  }
}

/**
 * スプレッドシートをリンク共有（閲覧可）に設定
 */
function shareSpreadsheet() {
  var ssId = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  var ss = SpreadsheetApp.openById(ssId);
  var file = DriveApp.getFileById(ssId);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.EDIT);
  Logger.log('スプレッドシートをリンク共有（編集可）に設定しました');
  Logger.log('URL: ' + ss.getUrl());
}

/**
 * テスト: らくらく登録用シートに「要登録」データを挿入
 */
function testInsertRow() {
  var ssId = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  var ss = SpreadsheetApp.openById(ssId);
  var sheet = ss.getSheetByName('らくらく登録用');
  sheet.appendRow([
    '要登録',
    new Date().toLocaleString('ja-JP'),
    'テストフロージュク',
    'テストフロー塾',
    '男',
    'フロー太郎',
    'テストフロージュク',
    'フロータロウ',
    '小', '1', '2000/1/1',
    'アリマ',
    'テストフロー塾',
    '',
    '460-0008',
    '愛知県名古屋市中区栄2-2-2',
    '052-111-2222',
    '',
    '090-1111-2222',
    'testflow@example.com',
    '',
    'お申込',
    '生徒'
  ]);
  Logger.log('テストデータを挿入しました');
}

/**
 * E2Eテスト: 新規塾が速読+プログラミング+エデュプラスを申込
 * フォーム送信→全シート書き込み→らくらく登録用に「要登録」
 */
function testE2E_NewJuku() {
  var ssId = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  var ss = SpreadsheetApp.openById(ssId);
  var timestamp = Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyy/MM/dd HH:mm:ss');

  // テストデータ（新規塾: さくら学習塾）
  var jukuName = 'さくら学習塾';
  var jukuKana = 'サクラガクシュウジュク';
  var representative = '桜田 一郎';
  var representativeKana = 'サクラダ イチロウ';

  // 1. 全件一覧に書き込み
  Logger.log('1. 全件一覧に書き込み...');
  var allSheet = ss.getSheetByName('全件一覧');
  allSheet.appendRow([
    timestamp,                    // タイムスタンプ
    'sakura-test@example.com',    // メールアドレス
    'はじめてお問い合わせ',        // お客様情報確認
    'お申込',                     // 申込種別
    '',                           // 既存ID
    jukuName,                     // 塾名
    jukuKana,                     // 塾名（ヨミ）
    '個人事業主',                  // 会社/個人
    representative,               // 代表者名
    representativeKana,           // 代表者名（ヨミ）
    '塾長',                       // 代表者役職
    'じゅくちょう',                // 代表者役職（ヨミ）
    '464-0075',                   // 本社郵便番号
    '愛知県名古屋市千種区内山3-1-1', // 本社住所
    'あいちけんなごやしちくさくうちやま', // 本社住所（ヨミ）
    '052-733-0001',               // 法人電話
    '',                           // 法人FAX
    'sakura@example.com',         // 法人メール
    '', '', '', '', '', '',       // 塾本部（空）
    '男',                         // 窓口性別
    '桜田 一郎',                   // 窓口担当者名
    'サクラダ イチロウ',            // 窓口担当者（ヨミ）
    '塾長', 'じゅくちょう',         // 窓口役職
    '090-1234-5678',              // 窓口電話
    'sakura@example.com',         // 窓口メール
    '本社所在地に送付',            // 請求書送付先
    'さくら学習塾',                // 請求書宛名
    'サクラガクシュウジュク',       // 請求書宛名（ヨミ）
    '', '', '', '', '',           // 請求書その他（空）
    '', '', '', '', '', '',       // 経理（空）
    '申込（パックを下記で選択）',   // eduplus+
    'フルパック ★おススメ',        // eduplus+パック
    '',                           // BUNRI VICTORY
    'マインクラフトコース, 100万人の速読', // カルチャーキッズ
    'いいえ（対象コンテンツは選択していない）', // 協会入会確認
    '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '',
    '',                           // 備考
    '未処理'                      // 処理ステータス
  ]);

  // 2. らくらく登録用に書き込み（「要登録」ステータス）
  Logger.log('2. らくらく登録用に書き込み...');
  var rakuSheet = ss.getSheetByName('らくらく登録用');
  rakuSheet.appendRow([
    '要登録',                          // A: 処理ステータス
    timestamp,                         // B: タイムスタンプ
    jukuKana,                          // C: 生徒フリガナ ← 塾名ヨミ
    jukuName,                          // D: 生徒氏名 ← 塾名
    '男',                              // E: 性別
    representative,                    // F: 学校名(小) ← 代表者名
    'サクラガクシュウジュク',            // G: 学校名(中) ← 請求書宛名ヨミ
    representativeKana,                // H: 学校名(高) ← 代表者名ヨミ
    '小',                              // I: 学種
    '1',                               // J: 学年
    '2000/1/1',                        // K: 生年月日
    'アリマ',                           // L: 保護者フリガナ ← 名大SKY担当者
    'さくら学習塾',                     // M: 保護者漢字 ← 請求書宛名
    '',                                // N: お勤め先
    '464-0075',                        // O: 郵便番号
    '愛知県名古屋市千種区内山3-1-1',     // P: 住所
    '052-733-0001',                    // Q: TEL
    '',                                // R: FAX
    '090-1234-5678',                   // S: 緊急連絡先
    'sakura@example.com',              // T: メール1
    '',                                // U: メール2
    'お申込',                           // V: 会員種別
    '生徒'                             // W: ユーザー種別
  ]);

  // 3. コンテンツ別シートに書き込み
  var contentBase = [
    timestamp, '', 'sakura-test@example.com', 'お申込',
    jukuName, jukuKana, representative,
    '愛知県名古屋市千種区内山3-1-1', '052-733-0001', 'sakura@example.com',
    '桜田 一郎', '090-1234-5678', 'sakura@example.com'
  ];

  Logger.log('3. eduplus+シートに書き込み...');
  var eduplusSheet = ss.getSheetByName('eduplus+');
  eduplusSheet.appendRow(contentBase.concat(['申込（フルパック ★おススメ）', '']));

  Logger.log('4. マインクラフトコースシートに書き込み...');
  var mcSheet = ss.getSheetByName('マインクラフトコース');
  mcSheet.appendRow(contentBase.concat(['マインクラフトコース', '']));

  Logger.log('5. 100万人の速読シートに書き込み...');
  var sokudokuSheet = ss.getSheetByName('100万人の速読');
  sokudokuSheet.appendRow(contentBase.concat(['100万人の速読', '']));

  Logger.log('');
  Logger.log('=== E2Eテストデータ挿入完了 ===');
  Logger.log('塾名: ' + jukuName);
  Logger.log('コンテンツ: eduplus+(フルパック), マインクラフトコース, 100万人の速読');
  Logger.log('');
  Logger.log('webhook_server.js が30秒以内に検知して、らくらく登録を実行します。');
  Logger.log('Telegramで進捗を確認してください。');
}
