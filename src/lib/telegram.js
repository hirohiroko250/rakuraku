/**
 * Telegram API 共通モジュール
 * sendTelegram / telegramAPI / waitForTelegramCallback を一元管理
 */

const https = require('https');
const { TELEGRAM_TOKEN, TELEGRAM_CHAT_ID } = require('./config');

let telegramOffset = 0;

function telegramAPI(method, params) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify(params);
    const req = https.request({
      hostname: 'api.telegram.org',
      path: '/bot' + TELEGRAM_TOKEN + '/' + method,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    }, res => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch (e) { reject(new Error('Telegram API parse error')); }
      });
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

function sendTelegram(text, replyMarkup) {
  const params = { chat_id: TELEGRAM_CHAT_ID, text, parse_mode: 'HTML' };
  if (replyMarkup) params.reply_markup = replyMarkup;
  return telegramAPI('sendMessage', params);
}

async function waitForTelegramCallback(promptText, buttons, timeoutMs) {
  const msg = await sendTelegram(promptText, {
    inline_keyboard: buttons,
  });
  const messageId = msg.result && msg.result.message_id;

  const deadline = timeoutMs ? Date.now() + timeoutMs : Infinity;

  while (Date.now() < deadline) {
    const updates = await telegramAPI('getUpdates', {
      offset: telegramOffset,
      timeout: 10,
    });

    if (updates.result) {
      for (const update of updates.result) {
        telegramOffset = update.update_id + 1;
        if (update.callback_query) {
          const cb = update.callback_query;
          if (messageId && cb.message && cb.message.message_id === messageId) {
            await telegramAPI('answerCallbackQuery', {
              callback_query_id: cb.id,
            });
            return cb.data;
          }
        }
      }
    }

    await new Promise(r => setTimeout(r, 1000));
  }

  return null;
}

function setOffset(offset) {
  telegramOffset = offset;
}

function getOffset() {
  return telegramOffset;
}

module.exports = {
  telegramAPI,
  sendTelegram,
  waitForTelegramCallback,
  setOffset,
  getOffset,
};
