/**
 * 【名大SKY】フォーム送信時の自動処理
 *
 * ■ 処理内容:
 *   1. 全件一覧シートに回答を記録
 *   2. 既存顧客チェック → 既存あり: スキップ / 既存なし: 新規登録
 *   3. らくらく登録用シートに入力ガイド付きデータを生成
 *   4. 選択されたコンテンツごとのシートにデータを振り分け
 *   5. 協会入会対象者は協会入会シートにも記録
 *
 * ■ セットアップ:
 *   Step 1: createRakurakuForm() でフォーム生成（create_form.gs）
 *   Step 2: setupSpreadsheet() でスプレッドシート・シート作成
 *   Step 3: setupFormTrigger() でトリガー設定（create_form.gs）
 */

// ========== 設定 ==========
var SPREADSHEET_ID = ''; // setupSpreadsheet() 実行後に自動設定される

// シート名一覧
var SHEET_NAMES = {
  ALL:          '全件一覧',
  RAKURAKU:     'らくらく登録用',
  EDUPLUS:      'eduplus+',
  BV:           'BUNRI VICTORY',
  MINECRAFT:    'マインクラフトコース',
  GAME_CREATOR: 'ゲームクリエイターズコース',
  SOROBAN:      'そろばん教室',
  BIMOJI:       '美文字キッズ教室',
  FUDEKKO:      '習字の筆っこ',
  SANSU:        '算数・国語・英語教室',
  SOKUDOKU:     '100万人の速読',
  SHIKOURYOKU:  '思考力教材',
  YOUJI:        '幼児教育・右脳開発教材',
  SHOGI:        'スマイル将棋',
  GAKURYOKU:    '全国学力向上テスト',
  SOKUDOKU_TANDOKU: '100万人の速読（単独）',
  ASSOCIATION:  '協会入会'
};

// カルチャーキッズのコース名 → シート名マッピング
var CK_COURSE_MAP = {
  'マインクラフトコース':       SHEET_NAMES.MINECRAFT,
  'ゲームクリエイターズコース':  SHEET_NAMES.GAME_CREATOR,
  'そろばん教室':               SHEET_NAMES.SOROBAN,
  '美文字キッズ教室':           SHEET_NAMES.BIMOJI,
  '習字の筆っこ':               SHEET_NAMES.FUDEKKO,
  '算数・国語・英語教室':       SHEET_NAMES.SANSU,
  '100万人の速読':              SHEET_NAMES.SOKUDOKU,
  '思考力教材':                 SHEET_NAMES.SHIKOURYOKU,
  '幼児教育・右脳開発教材':     SHEET_NAMES.YOUJI,
  'スマイル将棋':               SHEET_NAMES.SHOGI,
  '全国学力向上テスト':         SHEET_NAMES.GAKURYOKU,
  '100万人の速読（単独契約）':  SHEET_NAMES.SOKUDOKU_TANDOKU
};

// 協会入会が必要なコース
var ASSOCIATION_REQUIRED = [
  'マインクラフトコース',
  '美文字キッズ教室',
  '習字の筆っこ',
  '算数・国語・英語教室'
];


// ============================================================
// Step 2: スプレッドシート・シート作成
// ============================================================
function setupSpreadsheet() {
  var ss = SpreadsheetApp.create('【名大SKY】コンテンツ総合申込 データ');

  // 全シートを作成
  var sheetNames = Object.values(SHEET_NAMES);
  for (var i = 0; i < sheetNames.length; i++) {
    if (i === 0) {
      // 最初のシート（デフォルトのSheet1）をリネーム
      ss.getActiveSheet().setName(sheetNames[i]);
    } else {
      ss.insertSheet(sheetNames[i]);
    }
  }

  // 各シートにヘッダーを設定
  setupAllHeaders_(ss);

  // スプレッドシートIDを保存
  PropertiesService.getScriptProperties().setProperty('SPREADSHEET_ID', ss.getId());

  Logger.log('========================================');
  Logger.log('スプレッドシートが作成されました！');
  Logger.log('URL: ' + ss.getUrl());
  Logger.log('ID: ' + ss.getId());
  Logger.log('========================================');

  return ss;
}


// ============================================================
// 各シートのヘッダー設定
// ============================================================
function setupAllHeaders_(ss) {
  // 全件一覧
  var allHeaders = [
    'タイムスタンプ', 'メールアドレス', 'お客様情報確認', '申込種別',
    '既存ID', '塾名', '塾名（ヨミ）', '会社/個人',
    '代表者名', '代表者名（ヨミ）', '代表者役職', '代表者役職（ヨミ）',
    '本社郵便番号', '本社住所', '本社住所（ヨミ）', '法人電話', '法人FAX', '法人メール',
    '塾本部郵便番号', '塾本部住所', '塾本部住所（ヨミ）', '塾本部電話', '塾本部FAX', '塾本部メール',
    '窓口性別', '窓口担当者名', '窓口担当者（ヨミ）', '窓口役職', '窓口役職（ヨミ）', '窓口電話', '窓口メール',
    '請求書送付先', '請求書宛名', '請求書宛名（ヨミ）',
    '請求書送付先名', '請求書送付先名（ヨミ）', '請求書送付先〒', '請求書送付先住所', '請求書送付先電話',
    '経理担当者名', '経理担当者（ヨミ）', '経理役職', '経理役職（ヨミ）', '経理電話', '経理メール',
    'eduplus+', 'eduplus+パック', 'BUNRI VICTORY', 'カルチャーキッズ',
    '協会入会確認', '協会会員種別',
    '協会社名', '協会社名（ヨミ）', '協会〒', '協会所在地', '協会所在地（ヨミ）',
    '協会電話', '協会FAX', '協会教場名', '協会教場メール', '協会HP',
    '協会責任者', '協会責任者（ヨミ）', '協会責任者役職', '協会代表者略歴', '協会推薦理事名',
    '検定教室〒', '検定教室所在地', '検定電話', '検定FAX', '検定メール', '検定教室名',
    '備考', '処理ステータス'
  ];
  setHeaders_(ss, SHEET_NAMES.ALL, allHeaders);

  // らくらく登録用
  var rakurakuHeaders = [
    '処理ステータス', 'タイムスタンプ',
    '【らくらく】生徒フリガナ ← 塾名ヨミ',
    '【らくらく】生徒氏名 ← 塾名',
    '【らくらく】性別 ← 窓口担当者性別',
    '【らくらく】学校名(小学校) ← 代表者名',
    '【らくらく】学校名(中学校) ← 請求書宛名ヨミ',
    '【らくらく】学校名(高校) ← 代表者名ヨミ',
    '【らくらく】学種 ← 固定:小',
    '【らくらく】学年 ← 固定:1',
    '【らくらく】生年月日 ← 固定:2000/1/1',
    '【らくらく】保護者フリガナ ← 名大SKY担当者',
    '【らくらく】保護者漢字 ← 請求書宛名',
    '【らくらく】お勤め先 ← 販売代理店',
    '【らくらく】郵便番号 ← 本社〒',
    '【らくらく】住所 ← 本社住所',
    '【らくらく】TEL ← 法人電話',
    '【らくらく】FAX ← 法人FAX',
    '【らくらく】緊急連絡先 ← 窓口電話',
    '【らくらく】メール1 ← 窓口メール',
    '【らくらく】メール2 ← 法人メール',
    '【らくらく】会員種別 ← お申込→WEB/体験→TEL',
    '【らくらく】ユーザー種別 ← 固定:生徒',
    '入力ガイド'
  ];
  setHeaders_(ss, SHEET_NAMES.RAKURAKU, rakurakuHeaders);

  // コンテンツ共通ヘッダー
  var contentHeaders = [
    'タイムスタンプ', '家族コード', 'メールアドレス', '申込種別', '塾名', '塾名（ヨミ）',
    '代表者名', '本社住所', '法人電話', '法人メール', '窓口担当者', '窓口電話', '窓口メール',
    '選択内容', '備考'
  ];

  // 全コンテンツシートにヘッダー設定
  var contentSheets = [
    SHEET_NAMES.EDUPLUS, SHEET_NAMES.BV,
    SHEET_NAMES.MINECRAFT, SHEET_NAMES.GAME_CREATOR, SHEET_NAMES.SOROBAN,
    SHEET_NAMES.BIMOJI, SHEET_NAMES.FUDEKKO, SHEET_NAMES.SANSU,
    SHEET_NAMES.SOKUDOKU, SHEET_NAMES.SHIKOURYOKU, SHEET_NAMES.YOUJI,
    SHEET_NAMES.SHOGI, SHEET_NAMES.GAKURYOKU, SHEET_NAMES.SOKUDOKU_TANDOKU
  ];
  for (var i = 0; i < contentSheets.length; i++) {
    setHeaders_(ss, contentSheets[i], contentHeaders);
  }

  // 協会入会シート
  var assocHeaders = [
    'タイムスタンプ', 'メールアドレス', '塾名', '対象コンテンツ',
    '会員種別', '協会社名', '協会社名（ヨミ）',
    '協会〒', '協会所在地', '協会所在地（ヨミ）', '協会電話', '協会FAX',
    '協会教場名', '協会教場メール', '協会HP',
    '協会責任者', '協会責任者（ヨミ）', '協会責任者役職',
    '協会代表者略歴', '協会推薦理事名',
    '検定教室〒', '検定教室所在地', '検定電話', '検定FAX', '検定メール', '検定教室名'
  ];
  setHeaders_(ss, SHEET_NAMES.ASSOCIATION, assocHeaders);
}

function setHeaders_(ss, sheetName, headers) {
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) return;
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  sheet.getRange(1, 1, 1, headers.length)
    .setBackground('#4a148c')
    .setFontColor('#ffffff')
    .setFontWeight('bold');
  sheet.setFrozenRows(1);
}


// ============================================================
// フォーム送信時の自動処理
// ============================================================
function onFormSubmit(e) {
  var ss = getSpreadsheet_();
  if (!ss) {
    Logger.log('エラー: スプレッドシートが見つかりません。setupSpreadsheet()を実行してください。');
    return;
  }

  // フォーム回答を取得
  var formData = extractFormData_(e);
  var timestamp = Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyy/MM/dd HH:mm:ss');

  // 1. 全件一覧に記録
  writeToAllSheet_(ss, formData, timestamp);

  // 2. 既存顧客チェック
  var isExisting = (formData['お客様情報確認'] || '').indexOf('現在利用中') >= 0;

  // 3. らくらく登録用データ生成 / 既存顧客の体験→本入会切替
  if (!isExisting) {
    writeToRakurakuSheet_(ss, formData, timestamp);
  } else {
    // 既存顧客: 体験→本入会の切替処理
    var existingId = formData['既存ID'] || '';
    var rakuSheet = ss.getSheetByName(SHEET_NAMES.RAKURAKU);
    var allSheet = ss.getSheetByName(SHEET_NAMES.ALL);

    // 全件一覧から既存データを検索して体験ユーザーか判定
    var isTrialUpgrade = false;
    var existingRowNum = -1;
    if (allSheet) {
      var allData = allSheet.getDataRange().getValues();
      for (var r = 1; r < allData.length; r++) {
        var rowId = String(allData[r][4] || '').trim(); // 既存ID列
        var rowName = String(allData[r][5] || '').trim(); // 塾名列
        var rowStatus = String(allData[r][allData[r].length - 1] || '').trim(); // 処理ステータス列
        if ((existingId && rowId === existingId) ||
            (formData['塾名'] && rowName === formData['塾名'])) {
          if (rowStatus.indexOf('体験') >= 0) {
            isTrialUpgrade = true;
            existingRowNum = r + 1;
          }
          break;
        }
      }
    }

    if (isTrialUpgrade && allSheet) {
      // 体験→本入会切替: ステータス履歴を更新
      var statusCol = allSheet.getLastColumn(); // 処理ステータス列
      var currentStatus = allSheet.getRange(existingRowNum, statusCol).getValue();
      var historyText = currentStatus + ' → ' + timestamp + ' 本入会切替（契約フォームから）';
      allSheet.getRange(existingRowNum, statusCol).setValue(historyText);

      // らくらく登録用にも切替記録を追加
      if (rakuSheet) {
        rakuSheet.appendRow([
          '体験→本入会切替', timestamp,
          formData['塾名（ヨミ）'] || '', formData['塾名'] || '',
          '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '',
          'お申込', '生徒',
          '既存ID: ' + existingId + ' / 体験→本入会切替 / 元ステータス: ' + currentStatus
        ]);
      }

      // Telegram通知
      var TELEGRAM_TOKEN = '8747647853:AAGdZh8StRFPie6Q9fUsLCecojSCqhMgpho';
      var TELEGRAM_CHAT_ID = '-5016632212';
      try {
        UrlFetchApp.fetch('https://api.telegram.org/bot' + TELEGRAM_TOKEN + '/sendMessage', {
          method: 'post',
          contentType: 'application/json',
          payload: JSON.stringify({
            chat_id: TELEGRAM_CHAT_ID,
            text: '🔄 体験→本入会切替\n\n' +
              '塾名: ' + (formData['塾名'] || '') + '\n' +
              '既存ID: ' + existingId + '\n' +
              '日時: ' + timestamp + '\n\n' +
              '以下のシステムのステータスを本入会に切り替えてください:\n' +
              '・らくらく: TEL会員→WEB会員\n' +
              '・速読: 体験中→本入会\n' +
              '・anpro: 体験中→本入会\n' +
              '・eduplus: 体験塾→契約塾',
            parse_mode: 'HTML',
          }),
          muteHttpExceptions: true,
        });
      } catch (e) {
        Logger.log('Telegram通知エラー: ' + e.message);
      }

      Logger.log('体験→本入会切替: ' + (formData['塾名'] || '') + ' (ID:' + existingId + ')');
    } else {
      // 既存顧客（体験以外）: スキップ記録
      if (rakuSheet) {
        rakuSheet.appendRow([
          '登録済み（スキップ）', timestamp,
          formData['塾名（ヨミ）'] || '', formData['塾名'] || '',
          '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '',
          '', '',
          '既存ID: ' + existingId + ' - 登録済みのためスキップ'
        ]);
      }
    }
  }

  // 4. コンテンツ別シートに振り分け
  routeToContentSheets_(ss, formData, timestamp);

  // 5. 協会入会シートに記録（自動判定）
  var ASSOCIATION_COURSES = ['マインクラフトコース', '美文字キッズ教室', '習字の筆っこ', '算数・国語・英語教室'];
  var needsAssociation = false;
  for (var c = 0; c < ASSOCIATION_COURSES.length; c++) {
    var courseVal = formData[ASSOCIATION_COURSES[c]] || '';
    if (courseVal && courseVal.indexOf('申込する') >= 0) {
      needsAssociation = true;
      break;
    }
  }

  var assocFormAnswer = formData['協会入会の確認'] || '';
  var userSaidYes = assocFormAnswer.indexOf('協会入会に進む') >= 0;

  if (needsAssociation || userSaidYes) {
    writeToAssociationSheet_(ss, formData, timestamp);
  }

  // 対象コンテンツを選択したのに「申込していない」を選んだ場合、Telegram通知
  if (needsAssociation && !userSaidYes) {
    var TELEGRAM_TOKEN = '8747647853:AAGdZh8StRFPie6Q9fUsLCecojSCqhMgpho';
    var TELEGRAM_CHAT_ID = '-5016632212';
    var msg = '⚠️ 協会入会の不整合\n\n' +
      '塾名: ' + (formData['塾名'] || '') + '\n' +
      '対象コンテンツを申込しているが、協会入会を「申込していない」と回答しています。\n' +
      '手動で確認してください。';
    try {
      UrlFetchApp.fetch('https://api.telegram.org/bot' + TELEGRAM_TOKEN + '/sendMessage', {
        method: 'post',
        contentType: 'application/json',
        payload: JSON.stringify({ chat_id: TELEGRAM_CHAT_ID, text: msg }),
        muteHttpExceptions: true,
      });
    } catch (e) {
      Logger.log('Telegram通知エラー: ' + e.message);
    }
  }

  // 6. Webhookでらくらく自動登録をトリガー
  if (!isExisting) {
    callWebhook_({ event: 'new_registration', jukuName: formData['塾名'] || '', timestamp: timestamp });
  }
}

/**
 * Webhookサーバーにらくらく登録をトリガー
 */
function callWebhook_(payload) {
  var WEBHOOK_URL = PropertiesService.getScriptProperties().getProperty('WEBHOOK_URL');
  if (!WEBHOOK_URL) {
    Logger.log('WEBHOOK_URLが未設定です。setWebhookUrl()を実行してください。');
    return;
  }
  try {
    var options = {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify(payload),
      muteHttpExceptions: true,
    };
    var response = UrlFetchApp.fetch(WEBHOOK_URL, options);
    Logger.log('Webhook呼び出し: ' + response.getResponseCode());
  } catch (e) {
    Logger.log('Webhook呼び出しエラー: ' + e.message);
  }
}

/**
 * 体験フォーム送信トリガーの設定
 */
function setupTrialFormTrigger() {
  var formId = PropertiesService.getScriptProperties().getProperty('TRIAL_FORM_ID');
  if (!formId) {
    Logger.log('エラー: 先に createTrialForm() を実行してください。');
    return;
  }

  // 既存トリガーを削除（重複防止）
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === 'onTrialFormSubmit') {
      ScriptApp.deleteTrigger(triggers[i]);
    }
  }

  ScriptApp.newTrigger('onTrialFormSubmit')
    .forForm(formId)
    .onFormSubmit()
    .create();

  Logger.log('体験フォーム送信トリガーを設定しました。');
}

/**
 * 体験フォーム送信時の処理
 */
function onTrialFormSubmit(e) {
  var ss = getSpreadsheet_();
  if (!ss) return;

  var formData = extractFormData_(e);
  var timestamp = Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyy/MM/dd HH:mm:ss');

  // 全件一覧に記録（体験として）
  var allSheet = ss.getSheetByName(SHEET_NAMES.ALL);
  if (allSheet) {
    allSheet.appendRow([
      timestamp,
      formData['メールアドレス'] || '',
      '体験',                           // お客様情報確認
      '体験',                           // 申込種別
      '',                               // 既存ID
      formData['塾名'] || '',
      formData['塾名（ヨミ）'] || '',
      formData['会社（法人）or 個人事業主'] || '',
      formData['代表者名'] || '',
      formData['代表者名（ヨミ）'] || '',
      formData['代表者 役職'] || '',
      formData['代表者 役職（ヨミ）'] || '',
      formData['本社所在地 郵便番号'] || '',
      formData['本社所在地 住所'] || '',
      formData['本社所在地 住所（ヨミ）'] || '',
      formData['法人 電話番号'] || '',
      formData['法人 FAX番号'] || '',
      formData['法人 メールアドレス'] || '',
      '', '', '', '', '', '',           // 塾本部（空）
      '', '', '', '', '', '', '',       // 窓口（空）
      '', '', '',                       // 請求書（空）
      '', '', '', '', '',               // 請求書その他（空）
      '', '', '', '', '', '',           // 経理（空）
      formData['映像教材'] ? (Array.isArray(formData['映像教材']) ? formData['映像教材'].join(', ') : formData['映像教材']) : '',
      '',                               // eduplus+パック
      formData['BUNRI VICTORY（文理ヴィクトリー）'] ? (Array.isArray(formData['BUNRI VICTORY（文理ヴィクトリー）']) ? formData['BUNRI VICTORY（文理ヴィクトリー）'].join(', ') : formData['BUNRI VICTORY（文理ヴィクトリー）']) : '',
      formData['カルチャーキッズ'] ? (Array.isArray(formData['カルチャーキッズ']) ? formData['カルチャーキッズ'].join(', ') : formData['カルチャーキッズ']) : '',
      '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '',
      formData['備考・ご要望'] || '',
      timestamp + ' 体験申込'
    ]);
  }

  // らくらく登録用に書き込み（体験 = TEL会員）
  var rakuSheet = ss.getSheetByName(SHEET_NAMES.RAKURAKU);
  if (rakuSheet) {
    rakuSheet.appendRow([
      '要登録',
      timestamp,
      formData['塾名（ヨミ）'] || '',
      formData['塾名'] || '',
      '',                                // 性別（体験フォームにはない）
      formData['代表者名'] || '',
      '',                                // 請求書宛名ヨミ
      formData['代表者名（ヨミ）'] || '',
      '小', '1', '2000/1/1',
      '',                                // 名大SKY担当者
      formData['塾名'] || '',            // 請求書宛名 = 塾名
      '',                                // 販売代理店
      formData['本社所在地 郵便番号'] || '',
      formData['本社所在地 住所'] || '',
      formData['法人 電話番号'] || '',
      formData['法人 FAX番号'] || '',
      formData['法人 電話番号'] || '',    // 緊急連絡先 = 法人電話
      formData['法人 メールアドレス'] || '',
      '',
      '体験',                            // 会員種別 = 体験(TEL)
      '生徒'
    ]);
  }

  // コンテンツ別シートに振り分け
  routeToContentSheets_(ss, formData, timestamp);

  Logger.log('体験フォーム送信処理完了: ' + (formData['塾名'] || ''));
}

/**
 * Webhook URLを設定する関数（手動実行用）
 */
function setWebhookUrl() {
  // ngrok等で取得した公開URLを設定
  // 例: PropertiesService.getScriptProperties().setProperty('WEBHOOK_URL', 'https://xxxx.ngrok.io/webhook');
  Logger.log('現在のURL: ' + (PropertiesService.getScriptProperties().getProperty('WEBHOOK_URL') || '未設定'));
  Logger.log('設定するには: PropertiesService.getScriptProperties().setProperty("WEBHOOK_URL", "https://your-url/webhook")');
}


// ============================================================
// フォーム回答をオブジェクトに変換
// ============================================================
function extractFormData_(e) {
  var formData = {};
  var responses = e.response.getItemResponses();
  for (var i = 0; i < responses.length; i++) {
    var title = responses[i].getItem().getTitle();
    var answer = responses[i].getResponse();
    formData[title] = answer;
  }
  formData['メールアドレス'] = e.response.getRespondentEmail() || '';
  return formData;
}


// ============================================================
// 全件一覧シートに書き込み
// ============================================================
function writeToAllSheet_(ss, d, ts) {
  var sheet = ss.getSheetByName(SHEET_NAMES.ALL);
  if (!sheet) return;

  var ckCourses = d['カルチャーキッズ'];
  var ckText = Array.isArray(ckCourses) ? ckCourses.join(', ') : (ckCourses || '');
  var bvChoices = d['BUNRI VICTORY（文理ヴィクトリー）'];
  var bvText = Array.isArray(bvChoices) ? bvChoices.join(', ') : (bvChoices || '');

  sheet.appendRow([
    ts, d['メールアドレス'], d['お客様情報確認'] || '', d['申込種別'] || '',
    d['既存ID'] || '', d['塾名'] || '', d['塾名（ヨミ）'] || '', d['会社（法人）or 個人事業主'] || '',
    d['代表者名'] || '', d['代表者名（ヨミ）'] || '', d['代表者 役職'] || '', d['代表者 役職（ヨミ）'] || '',
    d['本社所在地 郵便番号'] || '', d['本社所在地 住所'] || '', d['本社所在地 住所（ヨミ）'] || '',
    d['法人 電話番号'] || '', d['法人 FAX番号'] || '', d['法人 メールアドレス'] || '',
    d['塾（本部）所在地 郵便番号'] || '', d['塾（本部）所在地 住所'] || '', d['塾（本部）所在地 住所（ヨミ）'] || '',
    d['塾（本部）電話番号'] || '', d['塾（本部）FAX番号'] || '', d['塾（本部）メールアドレス'] || '',
    d['窓口ご担当者様 性別'] || '', d['窓口ご担当者名'] || '', d['窓口ご担当者名（ヨミ）'] || '',
    d['窓口ご担当者 役職'] || '', d['窓口ご担当者 役職（ヨミ）'] || '',
    d['窓口ご担当者 電話番号'] || '', d['窓口ご担当者 メールアドレス'] || '',
    d['請求書送付先'] || '', d['請求書宛名（会社名）'] || '', d['請求書宛名（ヨミ）'] || '',
    d['請求書送付先名'] || '', d['請求書送付先名（ヨミ）'] || '',
    d['請求書送付先 郵便番号'] || '', d['請求書送付先 住所'] || '', d['請求書送付先 電話番号'] || '',
    d['経理ご担当者名'] || '', d['経理ご担当者名（ヨミ）'] || '',
    d['経理ご担当者 役職'] || '', d['経理ご担当者 役職（ヨミ）'] || '',
    d['経理ご担当者 電話番号'] || '', d['経理ご担当者 メールアドレス'] || '',
    d['eduplus+（エデュプラス）教科書準拠映像教材【小・中・高】'] || '',
    d['eduplus+ パック選択（申込希望の方）'] || '',
    bvText, ckText,
    d['対象コンテンツの選択確認'] || '', d['会員種別'] || '',
    d['【協会】社名'] || '', d['【協会】社名（フリガナ）'] || '',
    d['【協会】所在地 郵便番号'] || '', d['【協会】所在地'] || '', d['【協会】所在地（フリガナ）'] || '',
    d['【協会】電話番号'] || '', d['【協会】FAX番号'] || '',
    d['【協会】ご利用教場名'] || '', d['【協会】教場メールアドレス'] || '', d['【協会】HPアドレス'] || '',
    d['【協会】責任者名'] || '', d['【協会】責任者名（フリガナ）'] || '', d['【協会】責任者 役職'] || '',
    d['【協会】代表者略歴'] || '', d['【協会】推薦理事名'] || '',
    d['【検定】教室所在地 郵便番号'] || '', d['【検定】教室所在地'] || '',
    d['【検定】電話番号'] || '', d['【検定】FAX番号'] || '',
    d['【検定】eメール'] || '', d['【検定】教室名'] || '',
    d['申込コンテンツに関する備考'] || '',
    timestamp + ' 契約申込'
  ]);
}


// ============================================================
// らくらく登録用シート（入力ガイド付き）
// ============================================================
function writeToRakurakuSheet_(ss, d, ts) {
  var sheet = ss.getSheetByName(SHEET_NAMES.RAKURAKU);
  if (!sheet) return;

  // 会員種別の変換
  var applicationType = d['申込種別'] || '';
  var memberType = (applicationType === 'お申込') ? 'WEB（申込）' : 'TEL（体験）';

  // 入力ガイドテキスト生成
  var guide = generateInputGuide_(d, memberType);

  var row = [
    '要登録',                                    // 処理ステータス
    ts,                                          // タイムスタンプ
    d['塾名（ヨミ）'] || '',                      // 生徒フリガナ ← 塾名ヨミ
    d['塾名'] || '',                             // 生徒氏名 ← 塾名
    d['窓口ご担当者様 性別'] || '',               // 性別 ← 窓口性別
    d['代表者名'] || '',                          // 学校名(小学校) ← 代表者名
    d['請求書宛名（ヨミ）'] || '',                // 学校名(中学校) ← 請求書宛名ヨミ
    d['代表者名（ヨミ）'] || '',                   // 学校名(高校) ← 代表者名ヨミ
    '小',                                        // 学種 ← 固定
    '1',                                         // 学年 ← 固定
    '2000/1/1',                                  // 生年月日 ← 固定
    '',                                          // 保護者フリガナ ← 名大SKY担当者（後で記入）
    d['請求書宛名（会社名）'] || '',               // 保護者漢字 ← 請求書宛名
    '',                                          // お勤め先 ← 販売代理店（後で記入）
    d['本社所在地 郵便番号'] || '',                // 郵便番号
    d['本社所在地 住所'] || '',                    // 住所
    d['法人 電話番号'] || '',                      // TEL
    d['法人 FAX番号'] || '',                      // FAX
    d['窓口ご担当者 電話番号'] || '',              // 緊急連絡先 ← 窓口電話
    d['窓口ご担当者 メールアドレス'] || '',         // メール1 ← 窓口メール
    d['法人 メールアドレス'] || '',                 // メール2 ← 法人メール
    memberType,                                   // 会員種別
    '生徒',                                       // ユーザー種別
    guide                                         // 入力ガイド
  ];

  sheet.appendRow(row);

  // 新規行の処理ステータスに色をつける
  var lastRow = sheet.getLastRow();
  sheet.getRange(lastRow, 1).setBackground('#ffcdd2').setFontWeight('bold');
}


// ============================================================
// らくらく入力ガイド生成
// ============================================================
function generateInputGuide_(d, memberType) {
  var lines = [];
  lines.push('=== らくらく登録 入力ガイド ===');
  lines.push('');
  lines.push('■ 基本情報');
  lines.push('  会員種別: ' + memberType);
  lines.push('  ユーザー種別: 「生徒」を選択');
  lines.push('');
  lines.push('■ 生徒情報（= 塾情報）');
  lines.push('  生徒フリガナ → ' + (d['塾名（ヨミ）'] || ''));
  lines.push('  生徒氏名 → ' + (d['塾名'] || ''));
  lines.push('  生徒ローマ字 → （空欄 or eduplusログインPW）');
  lines.push('  性別 → ' + (d['窓口ご担当者様 性別'] || '') + '（窓口担当者の性別）');
  lines.push('');
  lines.push('■ 学校名（= 代表者・請求書情報）');
  lines.push('  小学校 → ' + (d['代表者名'] || '') + '（代表者名）');
  lines.push('  中学校 → ' + (d['請求書宛名（ヨミ）'] || '') + '（請求書宛名ヨミ）');
  lines.push('  高校 → ' + (d['代表者名（ヨミ）'] || '') + '（代表者名ヨミ）');
  lines.push('');
  lines.push('■ 固定値（そのまま入力）');
  lines.push('  学種 → 「小学校」を選択');
  lines.push('  学年 → 「1」年');
  lines.push('  生年月日 → 西暦2000年 H 11年 1月 1日');
  lines.push('');
  lines.push('■ 保護者情報（= 請求書・担当者情報）');
  lines.push('  保護者フリガナ → （名大SKY担当者名を後で記入）');
  lines.push('  保護者様 → ' + (d['請求書宛名（会社名）'] || '') + '（請求書宛名）');
  lines.push('  お勤め先 → （販売代理店名を後で記入）');
  lines.push('');
  lines.push('■ 連絡先');
  lines.push('  郵便番号 → ' + (d['本社所在地 郵便番号'] || ''));
  lines.push('  住所 → ' + (d['本社所在地 住所'] || ''));
  lines.push('  TEL → ' + (d['法人 電話番号'] || ''));
  lines.push('  FAX → ' + (d['法人 FAX番号'] || ''));
  lines.push('  緊急連絡先 → ' + (d['窓口ご担当者 電話番号'] || '') + '（窓口担当者電話）');
  lines.push('');
  lines.push('■ メールアドレス');
  lines.push('  メール1 → ' + (d['窓口ご担当者 メールアドレス'] || '') + '（窓口担当者）');
  lines.push('  メール2 → ' + (d['法人 メールアドレス'] || '') + '（法人）');
  lines.push('');
  lines.push('■ パスワード');
  lines.push('  ログインPW → （登録後に設定）');
  lines.push('  eduplus PW → （登録後に設定）');

  return lines.join('\n');
}


// ============================================================
// コンテンツ別シートへの振り分け
// ============================================================
function routeToContentSheets_(ss, d, ts) {
  var baseInfo = buildContentBaseRow_(d, ts);

  // eduplus+
  var eduplusChoice = d['eduplus+（エデュプラス）教科書準拠映像教材【小・中・高】'] || '';
  if (eduplusChoice && eduplusChoice !== '希望しない') {
    var eduplusPack = d['eduplus+ パック選択（申込希望の方）'] || '';
    var detail = eduplusChoice + (eduplusPack ? ' / パック: ' + eduplusPack : '');
    writeToContentSheet_(ss, SHEET_NAMES.EDUPLUS, baseInfo, detail, d);
  }

  // BUNRI VICTORY
  var bvChoices = d['BUNRI VICTORY（文理ヴィクトリー）'];
  if (bvChoices) {
    var bvList = Array.isArray(bvChoices) ? bvChoices : [bvChoices];
    writeToContentSheet_(ss, SHEET_NAMES.BV, baseInfo, bvList.join(', '), d);
  }

  // カルチャーキッズ
  var ckChoices = d['カルチャーキッズ'];
  if (ckChoices) {
    var ckList = Array.isArray(ckChoices) ? ckChoices : [ckChoices];
    for (var i = 0; i < ckList.length; i++) {
      var courseName = ckList[i];
      var sheetName = CK_COURSE_MAP[courseName];
      if (sheetName) {
        writeToContentSheet_(ss, sheetName, baseInfo, courseName, d);
      }
    }
  }
}

function buildContentBaseRow_(d, ts) {
  return [
    ts,
    d['既存ID'] || '',  // 家族コード（既存IDがある場合はそれを使用）
    d['メールアドレス'] || '',
    d['申込種別'] || '',
    d['塾名'] || '',
    d['塾名（ヨミ）'] || '',
    d['代表者名'] || '',
    d['本社所在地 住所'] || '',
    d['法人 電話番号'] || '',
    d['法人 メールアドレス'] || '',
    d['窓口ご担当者名'] || '',
    d['窓口ご担当者 電話番号'] || '',
    d['窓口ご担当者 メールアドレス'] || ''
  ];
}

function writeToContentSheet_(ss, sheetName, baseInfo, detail, d) {
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) return;
  var row = baseInfo.concat([detail, d['申込コンテンツに関する備考'] || '']);
  sheet.appendRow(row);
}


// ============================================================
// 協会入会シートへの書き込み
// ============================================================
function writeToAssociationSheet_(ss, d, ts) {
  var sheet = ss.getSheetByName(SHEET_NAMES.ASSOCIATION);
  if (!sheet) return;

  // 対象コンテンツを特定
  var ckChoices = d['カルチャーキッズ'];
  var ckList = Array.isArray(ckChoices) ? ckChoices : (ckChoices ? [ckChoices] : []);
  var targetCourses = [];
  for (var i = 0; i < ckList.length; i++) {
    if (ASSOCIATION_REQUIRED.indexOf(ckList[i]) >= 0) {
      targetCourses.push(ckList[i]);
    }
  }

  sheet.appendRow([
    ts, d['メールアドレス'] || '', d['塾名'] || '', targetCourses.join(', '),
    d['会員種別'] || '',
    d['【協会】社名'] || '', d['【協会】社名（フリガナ）'] || '',
    d['【協会】所在地 郵便番号'] || '', d['【協会】所在地'] || '', d['【協会】所在地（フリガナ）'] || '',
    d['【協会】電話番号'] || '', d['【協会】FAX番号'] || '',
    d['【協会】ご利用教場名'] || '', d['【協会】教場メールアドレス'] || '', d['【協会】HPアドレス'] || '',
    d['【協会】責任者名'] || '', d['【協会】責任者名（フリガナ）'] || '', d['【協会】責任者 役職'] || '',
    d['【協会】代表者略歴'] || '', d['【協会】推薦理事名'] || '',
    d['【検定】教室所在地 郵便番号'] || '', d['【検定】教室所在地'] || '',
    d['【検定】電話番号'] || '', d['【検定】FAX番号'] || '',
    d['【検定】eメール'] || '', d['【検定】教室名'] || ''
  ]);
}


// ============================================================
// ヘルパー関数
// ============================================================
function getSpreadsheet_() {
  var id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (!id) return null;
  try {
    return SpreadsheetApp.openById(id);
  } catch (e) {
    Logger.log('スプレッドシートを開けませんでした: ' + e.message);
    return null;
  }
}
