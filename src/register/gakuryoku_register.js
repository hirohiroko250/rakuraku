const https = require('https');

const {
  GAKURYOKU_API_URL, GAKURYOKU_API_KEY,
  validateRequiredEnv,
} = require('../lib/config');
const { sendTelegram } = require('../lib/telegram');

validateRequiredEnv(['TELEGRAM_TOKEN', 'TELEGRAM_CHAT_ID', 'GAKURYOKU_API_KEY']);

/**
 * 全国学力向上テストに塾を登録（REST API）
 * @param {object} data - { jukuName, email, contactPerson?, phone?, address?, membershipType? }
 * @param {string} data.jukuName - 塾名（必須）
 * @param {string} data.email - メールアドレス（必須）
 * @param {string} [data.contactPerson] - 担当者名
 * @param {string} [data.phone] - 電話番号
 * @param {string} [data.address] - 住所
 * @param {'culture_kids'|'general'|'eduplus'} [data.membershipType] - 会員種別（デフォルト: general）
 */
async function registerGakuryoku(data) {
  console.log('=== 全国学力向上テスト 塾登録: ' + data.jukuName + ' ===\n');

  const payload = {
    api_key: GAKURYOKU_API_KEY,
    name: data.jukuName,
    email: data.email,
  };

  if (data.contactPerson) payload.contact_person = data.contactPerson;
  if (data.phone) payload.phone = data.phone;
  if (data.address) payload.address = data.address;
  if (data.membershipType) payload.membership_type = data.membershipType;

  console.log('APIリクエスト送信中...');
  console.log('  塾名: ' + data.jukuName);
  console.log('  メール: ' + data.email);
  if (data.contactPerson) console.log('  担当者: ' + data.contactPerson);
  if (data.phone) console.log('  電話: ' + data.phone);
  if (data.address) console.log('  住所: ' + data.address);
  console.log('  会員種別: ' + (data.membershipType || 'general'));

  const response = await postJSON(GAKURYOKU_API_URL, payload);

  if (!response.success) {
    const reason = response.error || response.message || 'unknown';
    console.log('\n*** 登録失敗: ' + reason + ' ***');
    await sendTelegram(
      `\u26a0\ufe0f <b>\u5168\u56fd\u5b66\u529b\u5411\u4e0a\u30c6\u30b9\u30c8 \u767b\u9332\u5931\u6557</b>\n\n` +
      `\u587e\u540d: ${data.jukuName}\n` +
      `\u30e1\u30fc\u30eb: ${data.email}\n` +
      `\u7406\u7531: ${reason}\n` +
      `\u624b\u52d5\u3067\u78ba\u8a8d\u3057\u3066\u304f\u3060\u3055\u3044\u3002`
    );
    return { success: false, reason };
  }

  const school = response.school;
  console.log('\n=== 登録成功！ ===');
  console.log('  school_id: ' + school.school_id);
  console.log('  ログインURL: https://kouzyoutest.com');
  console.log('  ID/PW: ' + school.school_id + ' / ' + school.school_id);

  await sendTelegram(
    `\u2705 <b>\u5168\u56fd\u5b66\u529b\u5411\u4e0a\u30c6\u30b9\u30c8 \u587e\u767b\u9332\u5b8c\u4e86</b>\n\n` +
    `\u587e\u540d: ${school.name}\n` +
    `\u30e1\u30fc\u30eb: ${school.email}\n` +
    `school_id: ${school.school_id}\n` +
    `\u30ed\u30b0\u30a4\u30f3URL: https://kouzyoutest.com\n` +
    `ID: ${school.school_id}\n` +
    `PW: ${school.school_id}\n` +
    `\u4f1a\u54e1\u7a2e\u5225: ${data.membershipType || 'general'}\n` +
    `\u30e1\u30fc\u30eb\u9001\u4fe1: ${response.email_sent ? '\u2705' : '\u274c'}`
  );

  return { success: true, schoolId: school.school_id, school };
}

/**
 * HTTPS POST (JSON) ユーティリティ
 * @param {string} urlStr - リクエストURL
 * @param {object} body - JSONボディ
 * @returns {Promise<object>}
 */
function postJSON(urlStr, body) {
  return new Promise((resolve, reject) => {
    const url = new URL(urlStr);
    const payload = JSON.stringify(body);

    const req = https.request({
      hostname: url.hostname,
      port: url.port || 443,
      path: url.pathname + url.search,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload),
      },
    }, res => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        if (res.statusCode === 201 || res.statusCode === 200) {
          try {
            resolve(JSON.parse(data));
          } catch (e) {
            reject(new Error('レスポンスのJSON解析に失敗: ' + data.slice(0, 200)));
          }
        } else {
          let parsed;
          try { parsed = JSON.parse(data); } catch (_) { parsed = { error: data.slice(0, 200) }; }
          resolve({ success: false, ...parsed, _statusCode: res.statusCode });
        }
      });
    });

    req.on('error', reject);
    req.setTimeout(30000, () => {
      req.destroy(new Error('リクエストタイムアウト（30秒）'));
    });
    req.write(payload);
    req.end();
  });
}

// テスト実行
async function main() {
  const result = await registerGakuryoku({
    jukuName: 'さくら学習塾',
    email: 'sakura@example.com',
    contactPerson: '桜田 一郎',
    phone: '052-733-0001',
    address: '愛知県名古屋市千種区内山3-1-1',
    membershipType: 'general',
  });
  console.log('\n結果:', JSON.stringify(result));
}

main().catch(err => { console.error('エラー:', err.message); process.exit(1); });

module.exports = { registerGakuryoku };
