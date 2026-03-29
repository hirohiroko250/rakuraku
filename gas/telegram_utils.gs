/**
 * Telegram通知ユーティリティ
 * トークンはスクリプトプロパティから取得する
 *
 * 設定方法:
 *   GASエディタ → プロジェクトの設定 → スクリプトプロパティ
 *   - TELEGRAM_TOKEN: Botトークン
 *   - TELEGRAM_CHAT_ID: 通知先チャットID
 */

/**
 * Telegramにメッセージを送信する
 * @param {string} text - 送信するテキスト（HTML形式対応）
 */
function sendTelegramNotification(text) {
  var props = PropertiesService.getScriptProperties();
  var token = props.getProperty('TELEGRAM_TOKEN');
  var chatId = props.getProperty('TELEGRAM_CHAT_ID');

  if (!token || !chatId) {
    Logger.log('Telegram設定が未完了です。スクリプトプロパティにTELEGRAM_TOKENとTELEGRAM_CHAT_IDを設定してください。');
    return;
  }

  try {
    UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify({
        chat_id: chatId,
        text: text,
        parse_mode: 'HTML',
      }),
      muteHttpExceptions: true,
    });
  } catch (e) {
    Logger.log('Telegram通知エラー: ' + e.message);
  }
}
