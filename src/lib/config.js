/**
 * 共通設定モジュール
 * すべての認証情報は環境変数から取得する
 */

const fs = require('fs');
const path = require('path');

// .env ファイルの簡易読み込み（dotenv不要）
const envPath = path.resolve(__dirname, '../../.env');
if (fs.existsSync(envPath)) {
  fs.readFileSync(envPath, 'utf8').split('\n').forEach(line => {
    const match = line.match(/^\s*([\w]+)\s*=\s*(.+?)\s*$/);
    if (match && !process.env[match[1]]) {
      process.env[match[1]] = match[2];
    }
  });
}

// ========== Telegram ==========
const TELEGRAM_TOKEN = process.env.TELEGRAM_TOKEN;
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID;

// ========== らくらく ==========
const RAKURAKU_LOGIN = 'https://www.anyschool.jp/rakuraku_eduplus/k/menu.aspx';
const RAKURAKU_UPLOAD_URL = 'https://www.anyschool.jp/rakuraku_eduplus/k/file_upload.aspx?mode=3';
const RAKURAKU_USER_LIST = 'https://www.anyschool.jp/rakuraku_eduplus/k/user_list.aspx';
const RAKURAKU_REGISTER_URL = 'https://www.anyschool.jp/rakuraku_eduplus/k/user_manager.aspx?index=0&dummy=';
const RAKURAKU_ID = process.env.RAKURAKU_ID;
const RAKURAKU_PW = process.env.RAKURAKU_PW;

// ========== 速読 ==========
const SOKUDOKU_URL = 'https://new.100mil-sokudoku.com/manager';
const SOKUDOKU_JUKU_LIST = 'https://new.100mil-sokudoku.com/Manager/JukuId/Index';
const SOKUDOKU_ID = process.env.SOKUDOKU_ID;
const SOKUDOKU_PW = process.env.SOKUDOKU_PW;

// ========== eduplus ==========
const EDUPLUS_LOGIN = 'https://www.eduplus.jp/eduplus/idreg/master/master_login.aspx';
const EDUPLUS_JUKU_REG = 'https://www.eduplus.jp/eduplus/idreg/master/juku_register.aspx';
const EDUPLUS_APPLY_LIST = 'https://www.eduplus.jp/eduplus/idreg/master/apply_list.aspx';
const EDUPLUS_ID = process.env.EDUPLUS_ID;
const EDUPLUS_PW = process.env.EDUPLUS_PW;

// ========== AnPro ==========
const ANPRO_URL = 'https://anpro.jp/';
const ANPRO_JUKU_LIST = 'https://anpro.jp/JukuId/Index';
const ANPRO_ID = process.env.ANPRO_ID;
const ANPRO_PW = process.env.ANPRO_PW;

// ========== 全国学力向上テスト ==========
const GAKURYOKU_API_URL = process.env.GAKURYOKU_API_URL || 'https://kouzyoutest.com/api/schools/register-webhook/';
const GAKURYOKU_API_KEY = process.env.GAKURYOKU_API_KEY;

// ========== スプレッドシート ==========
const SPREADSHEET_ID = process.env.SPREADSHEET_ID || '1QPkrGT_cNe49ugEfSZ_oc5PWOXSqD8JNSBw6uM6jIXM';
const SHEET_RAKURAKU = 'らくらく登録用';
const SHEET_ALL = '全件一覧';

// ========== サーバー ==========
const PORT = parseInt(process.env.PORT || '3456', 10);

// ========== 文字数制限 ==========
const FIELD_LIMITS = {
  '塾名': 20,
  '塾名（ヨミ）': 20,
  '代表者名': 20,
  '代表者名（ヨミ）': 20,
  '請求書宛名（会社名）': 20,
  '請求書宛名（ヨミ）': 20,
  '本社所在地 住所': 60,
  '法人 電話番号': 20,
  '窓口ご担当者名': 20,
  '窓口ご担当者 メールアドレス': 20,
  '法人 メールアドレス': 20,
};

// ========== OAuth（clasp認証） ==========
function getClaspCredentials() {
  const clasprcPath = path.join(require('os').homedir(), '.clasprc.json');
  const clasprc = JSON.parse(fs.readFileSync(clasprcPath, 'utf8'));
  return {
    clientId: clasprc.tokens.default.client_id,
    clientSecret: clasprc.tokens.default.client_secret,
    refreshToken: clasprc.tokens.default.refresh_token,
  };
}

function getScriptId() {
  const claspJsonPath = path.resolve(__dirname, '../../.clasp.json');
  const clasp = JSON.parse(fs.readFileSync(claspJsonPath, 'utf8'));
  return clasp.scriptId;
}

// 起動時バリデーション
function validateRequiredEnv(keys) {
  const missing = keys.filter(k => !process.env[k]);
  if (missing.length > 0) {
    console.error('必須の環境変数が未設定です: ' + missing.join(', '));
    console.error('.env.example を参考に .env ファイルを作成してください。');
    process.exit(1);
  }
}

module.exports = {
  TELEGRAM_TOKEN,
  TELEGRAM_CHAT_ID,
  RAKURAKU_LOGIN,
  RAKURAKU_UPLOAD_URL,
  RAKURAKU_USER_LIST,
  RAKURAKU_REGISTER_URL,
  RAKURAKU_ID,
  RAKURAKU_PW,
  SOKUDOKU_URL,
  SOKUDOKU_JUKU_LIST,
  SOKUDOKU_ID,
  SOKUDOKU_PW,
  EDUPLUS_LOGIN,
  EDUPLUS_JUKU_REG,
  EDUPLUS_APPLY_LIST,
  EDUPLUS_ID,
  EDUPLUS_PW,
  ANPRO_URL,
  ANPRO_JUKU_LIST,
  ANPRO_ID,
  ANPRO_PW,
  GAKURYOKU_API_URL,
  GAKURYOKU_API_KEY,
  SPREADSHEET_ID,
  SHEET_RAKURAKU,
  SHEET_ALL,
  PORT,
  FIELD_LIMITS,
  getClaspCredentials,
  getScriptId,
  validateRequiredEnv,
};
