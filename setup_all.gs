/**
 * Web Appとして実行可能にするためのエントリポイント
 */
function doGet() {
  var result = setupAll();
  return ContentService.createTextOutput(result).setMimeType(ContentService.MimeType.TEXT);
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
