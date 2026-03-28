/**
 * メール送信機能
 * 速読・エデュプラスの登録完了後にお客様にID/PW通知メールを送信
 */

// ============================================================
// エデュプラス メールテンプレート
// ============================================================
function getEduplusMailTemplate(data) {
  var greeting = data.formType === 'trial' ? 'お問い合わせいただき' : 'お申し込みをいただき';
  var loginUrl = data.loginUrl || 'https://www.eduplus.jp/eduplus/';

  var subject = '【eduplus+】ID・パスワードのご案内';

  var body = data.jukuName + '御中\n\n' +
    'お世話になります。\n' +
    '名大ＳＫＹ未来教育事業部です。\n' +
    'この度は' + greeting + 'ありがとうございました。\n\n' +
    'eduplus+の管理者ＩＤと体験用ＩＤをお送りさせていただきます。\n\n' +
    'マニュアルをご覧いただきご不明な箇所等ございましたら\n' +
    '担当者までお問い合せください。\n\n' +
    'よろしくお願いいたします。\n\n\n' +
    '■ログインＵＲＬ\n' +
    loginUrl + '\n\n\n' +
    '　   【管理者ID/パスワード】' + data.adminId + ' / ' + data.adminPw + '\n\n\n' +
    '　 【サンプルID/パスワード】' + data.sampleId + ' / ' + data.samplePw + '\n\n' +
    '下記より書類をダウンロードしてご確認ください。\n\n' +
    '◆2026年度営業日カレンダー\n' +
    'https://www.eduplus.website/eduplus/2026_eigyo.pdf\n\n' +
    '◆生徒用マニュアル\n' +
    'http://www.eduplus.website/eduplus/2021student_manual.pdf\n\n' +
    '◆講師用マニュアル\n' +
    'http://www.eduplus.website/eduplus/2021teacher_manual.pdf\n';

  return { subject: subject, body: body };
}

// ============================================================
// 速読 メールテンプレート（体験版）
// ============================================================
function getSokudokuTrialMailTemplate(data) {
  var subject = '【100万人の速読】無料体験版 ID・パスワードのご案内';

  var body = '◆無料体験版　' + data.jukuName + '　\n' +
    data.tantou + '様\n \n' +
    'お世話になります。\n' +
    '名大SKY営業部です。\n\n' +
    '100万人の速読のお申し込みをいただきありがとうございました。\n\n' +
    '本日より３０日間無料体験をしていただけますので、\n' +
    'ぜひお試しください。\n' +
    '※体験用生徒IDについても、何名でもご登録していただけます。\n\n' +
    '＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝\n' +
    '貴塾のアカウントについては下記の通りです。\n' +
    '＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝\n\n' +
    '①管理者画面（生徒の追加登録等）\n' +
    '≪ログインURL≫\n' +
    'https://new.100mil-sokudoku.com/manager\n' +
    '≪ログインID≫ \n' +
    data.loginId + '\n' +
    '≪ログインパスワード≫\n' +
    data.loginPw + '\n\n' +
    '生徒ＩＤは管理者サイトからご登録してご利用いただけます。\n\n\n' +
    '②管理者用マニュアル\n' +
    'https://www.eduplus.website/eduplus/sokudoku_admin_manual.pdf\n' +
    '※クリックしてもダウンロードされない場合は、ブラウザのＵＲＬに\n' +
    '　コピーしてダウンロードしてください。\n\n\n' +
    '○●-------------------------------------------------●○\n' +
    '≪正式申込は≫\n' +
    '名大ＳＫＹ担当営業マンにお問い合わせ\n' +
    'ください。\n\n' +
    '≪100万人の速読費用（税別）≫\n' +
    '■生徒ＩＤ\n' +
    '①カルチャーキッズユーザー塾　１００円/月\n' +
    '②エデュプラスユーザー塾　　　３００円/月\n' +
    '③一般塾　　　　　　　　　　１０００円/月\n\n' +
    '※100万人の速読専用の管理者ＩＤ料\n' +
    'などはかかりません。\n' +
    '○●-------------------------------------------------●○\n' +
    '非常にお値打ちですので、ぜひご利用ください！\n\n' +
    '以上、よろしくお願いいたします。\n\n\n' +
    '★☆彡★☆彡★☆彡★☆彡★☆彡★☆彡\n' +
    'お問い合わせはこちらまで！！！\n\n' +
    '株式会社名大ＳＫＹ営業部\n' +
    '担当：有馬・平野・勝野\n' +
    'eduplus@meidaisky.jp\n' +
    '★☆彡★☆彡★☆彡★☆彡★☆彡★☆彡\n';

  return { subject: subject, body: body };
}

// ============================================================
// 速読 メールテンプレート（契約版）
// ============================================================
function getSokudokuContractMailTemplate(data) {
  var subject = '【100万人の速読】ご契約 ID・パスワードのご案内';

  var body = data.jukuName + '　\n' +
    data.tantou + '様\n \n' +
    'お世話になります。\n' +
    '名大SKY営業部です。\n\n' +
    '100万人の速読のお申し込みをいただきありがとうございました。\n\n' +
    data.startMonth + 'より、ご登録いただいた内容で、課金の開始になります。\n' +
    'よろしくお願いします。\n\n' +
    '＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝\n' +
    '貴塾のアカウントについては下記の通りです。\n' +
    '＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝\n\n' +
    '①管理者画面（生徒の追加登録等）\n' +
    '≪ログインURL≫\n' +
    'https://new.100mil-sokudoku.com/manager\n' +
    '≪ログインID≫ \n' +
    data.loginId + '\n' +
    '≪ログインパスワード≫\n' +
    data.loginPw + '\n\n' +
    '生徒ＩＤは管理者サイトからご登録してご利用いただけます。\n\n\n' +
    '②管理者用マニュアル\n' +
    'https://www.eduplus.website/eduplus/sokudoku_admin_manual.pdf\n' +
    '※クリックしてもダウンロードされない場合は、ブラウザのＵＲＬに\n' +
    '　コピーしてダウンロードしてください。\n\n' +
    'ご不明な点がありましたらお気軽にお問い合わせください。\n' +
    '今後ともよろしくお願いいたします。\n\n\n' +
    '★☆彡★☆彡★☆彡★☆彡★☆彡★☆彡\n' +
    'お問い合わせはこちらまで！！！\n\n' +
    '株式会社名大ＳＫＹ営業部\n' +
    '担当：有馬・平野・勝野\n' +
    'eduplus@meidaisky.jp\n' +
    '★☆彡★☆彡★☆彡★☆彡★☆彡★☆彡\n';

  return { subject: subject, body: body };
}

// ============================================================
// メール送信（全アドレス宛）
// ============================================================
function sendNotificationMail(emails, template) {
  // 重複除去・空文字除去
  var uniqueEmails = [];
  for (var i = 0; i < emails.length; i++) {
    var email = (emails[i] || '').trim();
    if (email && email.indexOf('@') > 0 && uniqueEmails.indexOf(email) < 0) {
      uniqueEmails.push(email);
    }
  }

  if (uniqueEmails.length === 0) {
    Logger.log('送信先メールアドレスがありません');
    return { sent: 0 };
  }

  var sent = 0;
  for (var i = 0; i < uniqueEmails.length; i++) {
    try {
      GmailApp.sendEmail(uniqueEmails[i], template.subject, template.body, {
        from: 'eduplus@meidaisky.jp',
        name: '名大SKY 未来教育事業部',
      });
      Logger.log('メール送信: ' + uniqueEmails[i]);
      sent++;
    } catch (e) {
      Logger.log('メール送信エラー (' + uniqueEmails[i] + '): ' + e.message);
    }
  }

  return { sent: sent, total: uniqueEmails.length };
}

// ============================================================
// エデュプラス登録完了メール送信
// ============================================================
function sendEduplusMail(formData, registrationData) {
  var emails = [
    formData['メールアドレス'] || '',
    formData['窓口ご担当者 メールアドレス'] || '',
    formData['法人 メールアドレス'] || '',
  ];

  var template = getEduplusMailTemplate({
    jukuName: formData['塾名'] || '',
    formType: registrationData.formType || 'contract',
    loginUrl: registrationData.loginUrl || 'https://www.eduplus.jp/eduplus/',
    adminId: registrationData.adminId || '',
    adminPw: registrationData.adminPw || '',
    sampleId: registrationData.sampleId || '',
    samplePw: registrationData.samplePw || '',
  });

  var result = sendNotificationMail(emails, template);
  Logger.log('eduplus メール送信完了: ' + result.sent + '/' + result.total + '件');

  // Telegram通知
  var TELEGRAM_TOKEN = '8747647853:AAGdZh8StRFPie6Q9fUsLCecojSCqhMgpho';
  var TELEGRAM_CHAT_ID = '-5016632212';
  try {
    UrlFetchApp.fetch('https://api.telegram.org/bot' + TELEGRAM_TOKEN + '/sendMessage', {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify({
        chat_id: TELEGRAM_CHAT_ID,
        text: '📧 eduplus ID通知メール送信完了\n\n' +
          '塾名: ' + (formData['塾名'] || '') + '\n' +
          '送信先: ' + result.sent + '件\n' +
          'アドレス: ' + emails.filter(function(e) { return e; }).join(', '),
      }),
      muteHttpExceptions: true,
    });
  } catch (e) {}

  return result;
}

// ============================================================
// 速読登録完了メール送信
// ============================================================
function sendSokudokuMail(formData, registrationData) {
  var emails = [
    formData['メールアドレス'] || '',
    formData['窓口ご担当者 メールアドレス'] || '',
    formData['法人 メールアドレス'] || '',
  ];

  var template;
  if (registrationData.formType === 'trial') {
    template = getSokudokuTrialMailTemplate({
      jukuName: formData['塾名'] || '',
      tantou: formData['代表者名'] || formData['窓口ご担当者名'] || '',
      loginId: registrationData.loginId || '',
      loginPw: registrationData.loginPw || '',
    });
  } else {
    template = getSokudokuContractMailTemplate({
      jukuName: formData['塾名'] || '',
      tantou: formData['代表者名'] || formData['窓口ご担当者名'] || '',
      loginId: registrationData.loginId || '',
      loginPw: registrationData.loginPw || '',
      startMonth: registrationData.startMonth || '',
    });
  }

  var result = sendNotificationMail(emails, template);
  Logger.log('速読 メール送信完了: ' + result.sent + '/' + result.total + '件');

  // Telegram通知
  var TELEGRAM_TOKEN = '8747647853:AAGdZh8StRFPie6Q9fUsLCecojSCqhMgpho';
  var TELEGRAM_CHAT_ID = '-5016632212';
  try {
    UrlFetchApp.fetch('https://api.telegram.org/bot' + TELEGRAM_TOKEN + '/sendMessage', {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify({
        chat_id: TELEGRAM_CHAT_ID,
        text: '📧 速読 ID通知メール送信完了\n\n' +
          '塾名: ' + (formData['塾名'] || '') + '\n' +
          '種別: ' + (registrationData.formType === 'trial' ? '体験' : '契約') + '\n' +
          '送信先: ' + result.sent + '件',
      }),
      muteHttpExceptions: true,
    });
  } catch (e) {}

  return result;
}

// ============================================================
// テスト送信
// ============================================================
function testSendEduplusMail() {
  sendEduplusMail(
    { '塾名': 'テスト塾', 'メールアドレス': 'eduplus@meidaisky.jp' },
    { formType: 'contract', adminId: 'test00000', adminPw: 'testpw', sampleId: 'test10000', samplePw: 'testpw2' }
  );
}

function testSendSokudokuTrialMail() {
  sendSokudokuMail(
    { '塾名': 'テスト塾', '代表者名': 'テスト太郎', 'メールアドレス': 'eduplus@meidaisky.jp' },
    { formType: 'trial', loginId: '10352400000', loginPw: '3524' }
  );
}

function testSendSokudokuContractMail() {
  sendSokudokuMail(
    { '塾名': 'テスト塾', '代表者名': 'テスト太郎', 'メールアドレス': 'eduplus@meidaisky.jp' },
    { formType: 'contract', loginId: '10352400000', loginPw: '3524', startMonth: '4月1日' }
  );
}
