/**
 * Web App: GETリクエスト
 */
function doGet() {
  var result = setupAll();
  return ContentService.createTextOutput(result).setMimeType(ContentService.MimeType.TEXT);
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

  return ContentService.createTextOutput(JSON.stringify({ status: 'error', message: 'unknown action' })).setMimeType(ContentService.MimeType.JSON);
}

/**
 * 全セットアップを一括実行
 */
function setupAll() {
  Logger.log('====== セットアップ開始 ======');
  Logger.log('');

  // Step 1: フォーム生成
  Logger.log('--- Step 1: フォーム生成 ---');
  var form = createRakurakuForm();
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

  var result = '====== セットアップ完了 ======\n\n';
  result += 'フォーム編集URL: ' + form.getEditUrl() + '\n';
  result += 'フォーム回答URL: ' + form.getPublishedUrl() + '\n';
  result += 'スプレッドシートURL: ' + ss.getUrl() + '\n';

  Logger.log(result);
  return result;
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
