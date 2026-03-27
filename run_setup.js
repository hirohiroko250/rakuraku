const { google } = require('googleapis');

// clasp の認証情報を使用
// 認証情報は ~/.clasprc.json から取得
const fs = require('fs');
const path = require('path');
const clasprc = JSON.parse(fs.readFileSync(path.join(require('os').homedir(), '.clasprc.json'), 'utf8'));
const CLIENT_ID = clasprc.tokens.default.client_id;
const CLIENT_SECRET = clasprc.tokens.default.client_secret;
const REFRESH_TOKEN = clasprc.tokens.default.refresh_token;
// Script IDは .clasp.json から取得
const claspJson = JSON.parse(fs.readFileSync(path.join(__dirname, '.clasp.json'), 'utf8'));
const SCRIPT_ID = claspJson.scriptId;

async function main() {
  const oauth2Client = new google.auth.OAuth2(CLIENT_ID, CLIENT_SECRET);
  oauth2Client.setCredentials({ refresh_token: REFRESH_TOKEN });

  // トークンを更新
  const { credentials } = await oauth2Client.refreshAccessToken();
  oauth2Client.setCredentials(credentials);

  const script = google.script({ version: 'v1', auth: oauth2Client });

  console.log('setupAll を実行中... (最大2分かかります)');

  try {
    const res = await script.scripts.run({
      scriptId: SCRIPT_ID,
      requestBody: {
        function: 'setupAll',
        devMode: true,
      },
    });

    if (res.data.error) {
      console.error('実行エラー:', JSON.stringify(res.data.error, null, 2));
    } else {
      console.log('実行成功!');
      console.log('戻り値:', res.data.response?.result || '(なし)');
    }
  } catch (err) {
    console.error('エラーコード:', err.code);
    console.error('エラーメッセージ:', err.message);
    console.error('詳細:', JSON.stringify(err.errors || err.response?.data || {}, null, 2));
  }
}

main();
