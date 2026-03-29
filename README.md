# 名大SKY コンテンツ自動登録システム

Google フォームからの申込データを受け取り、各コンテンツプラットフォームへの塾登録を自動化するシステム。

## システム概要

```
Google Form → GAS(form_handler) → スプレッドシート振り分け
                                          ↓
                               webhook_server.js（ポーリング）
                                          ↓
                            ┌──────────┬──────────┬──────────┐
                            ↓          ↓          ↓          ↓
                        らくらく    eduplus+    速読     AnPro
                       (CSV Upload) (ブラウザ) (ブラウザ) (ブラウザ)
                                          ↓
                               mail_sender.gs（ID通知メール）
                                          ↓
                               mypage.gs（マイページ登録）
```

## ディレクトリ構成

```
├── gas/                    # Google Apps Script（clasp push対象）
│   ├── appsscript.json     # GAS マニフェスト
│   ├── setup_all.gs        # 初期セットアップ
│   ├── create_form.gs      # フォーム生成
│   ├── create_form_contract.gs
│   ├── create_form_trial.gs
│   ├── form_handler.gs     # フォーム送信ハンドラ
│   ├── mail_sender.gs      # メール送信
│   ├── mypage.gs           # マイページ
│   └── telegram_utils.gs   # Telegram通知（共通）
├── src/                    # Node.js サーバー/自動化
│   ├── webhook_server.js   # メインサーバー（ポーリング + 登録）
│   ├── register/           # 各プラットフォーム登録スクリプト
│   │   ├── rakuraku_register.js
│   │   ├── rakuraku_csv_upload.js
│   │   ├── sokudoku_register.js
│   │   ├── eduplus_register.js
│   │   └── anpro_register.js
│   └── lib/                # 共通ライブラリ
│       ├── config.js       # 設定・環境変数管理
│       ├── telegram.js     # Telegram API
│       └── browser.js      # Puppeteer 起動設定
├── tools/                  # ユーティリティ・調査スクリプト
├── test/                   # テスト用スクリプト
├── templates/              # CSV テンプレート、プレビューHTML
└── docs/                   # マイページ HTML
```

## セットアップ

### 1. 依存関係のインストール

```bash
npm install
```

### 2. 環境変数の設定

```bash
cp .env.example .env
# .env を編集して認証情報を設定
```

### 3. GAS スクリプトプロパティの設定

GAS エディタ → プロジェクトの設定 → スクリプトプロパティ:

| プロパティ名 | 説明 |
|---|---|
| `TELEGRAM_TOKEN` | Telegram Bot トークン |
| `TELEGRAM_CHAT_ID` | 通知先チャットID |

### 4. サーバー起動

```bash
npm start
```

### 5. GAS デプロイ

```bash
npm run push:gas
```

## 対応コンテンツ

| サービス | 登録方式 | スクリプト |
|---|---|---|
| らくらく (anyschool.jp) | CSV アップロード | `rakuraku_csv_upload.js` |
| eduplus+ | ブラウザ自動操作 | `eduplus_register.js` |
| 100万人の速読 | ブラウザ自動操作 | `sokudoku_register.js` |
| AnPro（プログラミング） | ブラウザ自動操作 | `anpro_register.js` |
