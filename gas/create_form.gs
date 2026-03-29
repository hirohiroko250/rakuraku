/**
 * 【名大SKY】らくらく登録用 Googleフォーム自動生成スクリプト
 * 対象: 塾・教育機関（B2B顧客登録）
 *
 * ■ 処理フロー:
 *   フォーム送信 → 既存データ照合 →
 *     既存なし → 新規登録行を作成（処理: 「要らくらく登録」）
 *     既存あり → スキップ（登録済みのためスキップ）
 *
 * ■ スプレッドシートのフィールドマッピング:
 *   らくらく「生徒フリガナ」  ← 塾名(ヨミ)
 *   らくらく「生徒漢字」      ← 塾名
 *   らくらく「性別」          ← 窓口担当者様性別
 *   らくらく「学校名(小学校)」← 代表者名
 *   らくらく「学校名(中学校)」← 請求書宛名ヨミ
 *   らくらく「学校名(高校)」  ← 代表者名ヨミ
 *   らくらく「学種」          ← 固定値「小」
 *   らくらく「学年」          ← 固定値「1」
 *   らくらく「生徒生年月日」  ← 固定値「2000/1/1」
 *   らくらく「保護者フリガナ」← 名大SKY担当者
 *   らくらく「保護者漢字」    ← 請求書宛名(会社名)
 *   らくらく「保護者お勤め先」← 販売代理店
 *   らくらく「郵便番号」      ← 本社所在地郵便番号
 *   らくらく「住所」          ← 本社所在地住所
 *   らくらく「TEL」           ← 法人電話番号
 *   らくらく「FAX」           ← 法人ファックス番号
 *   らくらく「緊急連絡先」    ← 窓口担当者様電話番号
 *   らくらく「メールアドレス1」← 窓口担当者メールアドレス
 *   らくらく「メールアドレス2」← 法人メールアドレス
 *   らくらく「ログインPW」    ← マイページログインパスワード
 *   らくらく「生徒ローマ字」  ← eduplusログインパスワード
 *   らくらく「会員種別」      ← 契約中→WEB / 体験→TEL
 *   らくらく「ユーザー種別」  ← 固定値「生徒」
 *
 * ■ 使い方:
 *   Step 1: createRakurakuForm() を実行 → フォーム生成
 *   Step 2: setupFormTrigger() を実行 → フォーム送信時の自動処理を設定
 */

// ========== 設定 ==========
// 既存顧客データのスプレッドシートID（URLから取得）
var MASTER_SPREADSHEET_ID = '1O1Oyf852Gf5FwooZLW1pJA52pS2XLYw3ZhPPplhxUAg';
var MASTER_SHEET_GID = 1851203778;

// 照合に使用する列（0始まり、Row2ヘッダー基準）
// 塾名 = 列インデックス6（G列）、既存ID = 列インデックス3（D列）
var COL_JUKU_NAME = 6;    // 塾名
var COL_EXISTING_ID = 3;  // 生徒ID 家族コード
var COL_MEMBER_TYPE = 31;  // 申込→WEB・体験→TEL（会員種別）

// 通知先メールアドレス（フォーム送信時に通知）
var NOTIFY_EMAIL = ''; // 必要に応じてメールアドレスを設定

// ============================================================
// Step 1: フォーム生成
// ============================================================
function createRakurakuForm() {
  var form = FormApp.create('名大SKY コンテンツ総合申込書');
  form.setDescription(
    '名大SKYコンテンツ総合申込書。\n' +
    'ご契約だけではなく体験をご希望の塾様もこちらの様式にご記入ください。'
  );
  form.setConfirmationMessage(
    'ご入力ありがとうございます。\n' +
    '登録完了後、ログイン情報等を別途ご連絡いたします。'
  );
  form.setCollectEmail(true);

  // ============================================================
  // ページ1: お客様情報確認
  // ============================================================
  var applicationTypeItem = form.addMultipleChoiceItem()
    .setTitle('お客様情報確認')
    .setHelpText('該当するものをお選びください。\n・現在利用中又は以前に利用していた = 現在名大SKYの有料コンテンツをご利用、又は以前にご利用されていたお客様\n・はじめてお問い合わせ = はじめてお問い合わせの塾様')
    .setRequired(true);

  // ============================================================
  // ページ2: 既存ID入力（既存顧客のみ）→ コンテンツ選択へジャンプ
  // ============================================================
  var pageExistingId = form.addPageBreakItem().setTitle('既存ID入力');

  form.addTextItem()
    .setTitle('既存ID')
    .setHelpText(
      '現在ご利用中のらくらくIDをご記入ください。\n' +
      '※IDが不明な場合は空欄で構いません。'
    );

  form.addMultipleChoiceItem()
    .setTitle('申込種別')
    .setHelpText('該当するものをお選びください。')
    .setChoiceValues(['お申込', '体験'])
    .setRequired(true);

  // ※既存顧客はこのページの後、コンテンツ選択へジャンプ（塾情報～経理はスキップ）

  // ============================================================
  // ページ3: 申込種別（はじめてお問い合わせの方）→ 分岐
  // ============================================================
  var pageJukuInfo = form.addPageBreakItem().setTitle('申込種別');

  var newApplicationType = form.addMultipleChoiceItem()
    .setTitle('申込種別')
    .setHelpText('該当するものをお選びください。')
    .setRequired(true);
  // ※分岐設定はページ定義後に行う（お申込→塾情報フル、体験→塾情報簡易）

  // ============================================================
  // 【お申込ルート】ページ4: 塾・教室情報
  // ============================================================
  var pageJukuFull = form.addPageBreakItem().setTitle('塾・教室情報（お申込）');

  form.addTextItem()
    .setTitle('塾名')
    .setHelpText('例：個別指導学進館')
    .setRequired(true);

  form.addTextItem()
    .setTitle('塾名（ヨミ）')
    .setHelpText('全角カタカナでご入力ください。例：コベツシドウガクシンカン')
    .setRequired(true);

  form.addMultipleChoiceItem()
    .setTitle('会社（法人）or 個人事業主')
    .setChoiceValues(['会社（法人）', '個人事業主'])
    .setRequired(true);

  // ============================================================
  // 【お申込ルート】ページ5: 代表者情報
  // ============================================================
  form.addPageBreakItem().setTitle('代表者情報（お申込）');

  form.addTextItem()
    .setTitle('代表者名')
    .setHelpText('例：山田 太郎')
    .setRequired(true);

  form.addTextItem()
    .setTitle('代表者名（ヨミ）')
    .setHelpText('例：ヤマダ タロウ')
    .setRequired(true);

  form.addTextItem()
    .setTitle('代表者 役職')
    .setHelpText('例：代表、塾長、代表取締役 など')
    .setRequired(true);

  form.addTextItem()
    .setTitle('代表者 役職（ヨミ）')
    .setHelpText('例：だいひょう、じゅくちょう など');

  // ============================================================
  // 【お申込ルート】ページ6: 本社所在地
  // ============================================================
  form.addPageBreakItem().setTitle('本社所在地（お申込）');

  form.addSectionHeaderItem()
    .setHelpText('法人（または個人事業主）の所在地をご入力ください。');

  form.addTextItem()
    .setTitle('本社所在地 郵便番号')
    .setHelpText('例：604-8176（ハイフン付き）')
    .setRequired(true)
    .setValidation(FormApp.createTextValidation()
      .requireTextMatchesPattern('^\\d{3}-?\\d{4}$')
      .setHelpText('郵便番号は「000-0000」の形式でご入力ください。')
      .build());

  form.addTextItem()
    .setTitle('本社所在地 住所')
    .setHelpText('都道府県名からご記入ください。例：京都市中京区御池通室町東入る 竜池町448-2 伊と幸ビル4F')
    .setRequired(true);

  form.addTextItem()
    .setTitle('本社所在地 住所（ヨミ）')
    .setHelpText('ひらがなでご入力ください。');

  form.addTextItem()
    .setTitle('法人 電話番号')
    .setHelpText('例：075-254-8901')
    .setRequired(true);

  form.addTextItem()
    .setTitle('法人 FAX番号')
    .setHelpText('例：075-254-8906');

  form.addTextItem()
    .setTitle('法人 メールアドレス')
    .setHelpText('法人の代表メールアドレス')
    .setRequired(true)
    .setValidation(FormApp.createTextValidation()
      .requireTextIsEmail()
      .build());

  // ============================================================
  // 【お申込ルート】ページ7: 塾（本部）所在地
  // ============================================================
  form.addPageBreakItem().setTitle('塾（本部）所在地');

  form.addSectionHeaderItem()
    .setHelpText('本社所在地と塾の所在地が異なる場合のみご記入ください。同じ場合は空欄で構いません。');

  form.addTextItem()
    .setTitle('塾（本部）所在地 郵便番号')
    .setHelpText('本社所在地と異なる場合のみ');

  form.addTextItem()
    .setTitle('塾（本部）所在地 住所')
    .setHelpText('本社所在地と異なる場合のみ');

  form.addTextItem()
    .setTitle('塾（本部）所在地 住所（ヨミ）');

  form.addTextItem()
    .setTitle('塾（本部）電話番号');

  form.addTextItem()
    .setTitle('塾（本部）FAX番号');

  form.addTextItem()
    .setTitle('塾（本部）メールアドレス')
    .setValidation(FormApp.createTextValidation()
      .requireTextIsEmail()
      .build());

  // ============================================================
  // ページ7: 窓口ご担当者情報（新規のみ）
  // ============================================================
  form.addPageBreakItem().setTitle('窓口ご担当者情報');

  form.addSectionHeaderItem()
    .setHelpText('名大SKYとの連絡窓口となるご担当者様の情報をご入力ください。');

  form.addMultipleChoiceItem()
    .setTitle('窓口ご担当者様 性別')
    .setChoiceValues(['男', '女'])
    .setRequired(true);

  form.addTextItem()
    .setTitle('窓口ご担当者名')
    .setHelpText('代表者と同じ場合も改めてご記入ください。');

  form.addTextItem()
    .setTitle('窓口ご担当者名（ヨミ）');

  form.addTextItem()
    .setTitle('窓口ご担当者 役職')
    .setHelpText('例：教室長、事務局長 など');

  form.addTextItem()
    .setTitle('窓口ご担当者 役職（ヨミ）');

  form.addTextItem()
    .setTitle('窓口ご担当者 電話番号')
    .setHelpText('直通の電話番号をご記入ください。')
    .setRequired(true);

  form.addTextItem()
    .setTitle('窓口ご担当者 メールアドレス')
    .setHelpText('主な連絡先メールアドレス')
    .setRequired(true)
    .setValidation(FormApp.createTextValidation()
      .requireTextIsEmail()
      .build());

  // ============================================================
  // ページ8: 請求書情報（新規のみ）
  // ============================================================
  form.addPageBreakItem().setTitle('請求書情報');

  form.addSectionHeaderItem()
    .setHelpText('請求書の送付先をお選びください。');

  form.addMultipleChoiceItem()
    .setTitle('請求書送付先')
    .setHelpText('請求書をお送りする住所をお選びください。')
    .setChoiceValues([
      '本社所在地に送付',
      '塾（本部）所在地に送付',
      'その他（下記に記入）'
    ])
    .setRequired(true);

  form.addTextItem()
    .setTitle('請求書宛名（会社名）')
    .setHelpText('例：株式会社学進館、個別指導学進館 など')
    .setRequired(true);

  form.addTextItem()
    .setTitle('請求書宛名（ヨミ）')
    .setRequired(true);

  form.addSectionHeaderItem()
    .setTitle('「その他」を選択された場合のみご記入ください')
    .setHelpText('上記で「その他」を選択された場合、以下に送付先をご記入ください。');

  form.addTextItem()
    .setTitle('請求書送付先名')
    .setHelpText('送付先の名称。例：○○事務所');

  form.addTextItem()
    .setTitle('請求書送付先名（ヨミ）');

  form.addTextItem()
    .setTitle('請求書送付先 郵便番号')
    .setHelpText('例：000-0000');

  form.addTextItem()
    .setTitle('請求書送付先 住所');

  form.addTextItem()
    .setTitle('請求書送付先 電話番号');

  // ============================================================
  // ページ9: 経理ご担当者情報（新規のみ）
  // ============================================================
  form.addPageBreakItem().setTitle('経理ご担当者情報');

  form.addSectionHeaderItem()
    .setHelpText('経理に関するご連絡先をご入力ください（任意）。');

  form.addTextItem()
    .setTitle('経理ご担当者名');

  form.addTextItem()
    .setTitle('経理ご担当者名（ヨミ）');

  form.addTextItem()
    .setTitle('経理ご担当者 役職');

  form.addTextItem()
    .setTitle('経理ご担当者 役職（ヨミ）');

  form.addTextItem()
    .setTitle('経理ご担当者 電話番号');

  form.addTextItem()
    .setTitle('経理ご担当者 メールアドレス')
    .setValidation(FormApp.createTextValidation()
      .requireTextIsEmail()
      .build());

  // ============================================================
  // 【体験ルート】ページT1: 塾・教室情報（体験）
  // ============================================================
  var pageJukuTrial = form.addPageBreakItem().setTitle('塾・教室情報（体験）');

  form.addTextItem()
    .setTitle('塾名')
    .setHelpText('例：個別指導学進館')
    .setRequired(true);

  form.addTextItem()
    .setTitle('塾名（ヨミ）')
    .setHelpText('全角カタカナでご入力ください。例：コベツシドウガクシンカン')
    .setRequired(true);

  form.addMultipleChoiceItem()
    .setTitle('会社（法人）or 個人事業主')
    .setChoiceValues(['会社（法人）', '個人事業主'])
    .setRequired(true);

  // ============================================================
  // 【体験ルート】ページT2: 代表者情報（体験）
  // ============================================================
  form.addPageBreakItem().setTitle('代表者情報（体験）');

  form.addTextItem()
    .setTitle('代表者名')
    .setHelpText('例：山田 太郎')
    .setRequired(true);

  form.addTextItem()
    .setTitle('代表者名（ヨミ）')
    .setHelpText('例：ヤマダ タロウ')
    .setRequired(true);

  form.addTextItem()
    .setTitle('代表者 役職')
    .setHelpText('例：代表、塾長、代表取締役 など')
    .setRequired(true);

  form.addTextItem()
    .setTitle('代表者 役職（ヨミ）')
    .setHelpText('例：だいひょう、じゅくちょう など');

  // ============================================================
  // 【体験ルート】ページT3: 本社所在地（体験）→ コンテンツへジャンプ
  // ============================================================
  var pageAddressTrial = form.addPageBreakItem().setTitle('本社所在地（体験）');

  form.addSectionHeaderItem()
    .setHelpText('法人（または個人事業主）の所在地をご入力ください。');

  form.addTextItem()
    .setTitle('本社所在地 郵便番号')
    .setHelpText('例：604-8176（ハイフン付き）')
    .setRequired(true)
    .setValidation(FormApp.createTextValidation()
      .requireTextMatchesPattern('^\\d{3}-?\\d{4}$')
      .setHelpText('郵便番号は「000-0000」の形式でご入力ください。')
      .build());

  form.addTextItem()
    .setTitle('本社所在地 住所')
    .setHelpText('都道府県名からご記入ください。')
    .setRequired(true);

  form.addTextItem()
    .setTitle('本社所在地 住所（ヨミ）')
    .setHelpText('ひらがなでご入力ください。');

  form.addTextItem()
    .setTitle('法人 電話番号')
    .setHelpText('例：075-254-8901')
    .setRequired(true);

  form.addTextItem()
    .setTitle('法人 FAX番号');

  form.addTextItem()
    .setTitle('法人 メールアドレス')
    .setRequired(true)
    .setValidation(FormApp.createTextValidation()
      .requireTextIsEmail()
      .build());

  // ============================================================
  // コンテンツ選択ページ（全員共通）
  // ============================================================
  var pageContent = form.addPageBreakItem().setTitle('申込コンテンツ・教材');

  // ============================================================
  // ページ分岐の設定
  // ============================================================
  // ページ1: お客様情報確認
  applicationTypeItem.setChoices([
    applicationTypeItem.createChoice('現在利用中又は以前に利用していた', pageExistingId),
    applicationTypeItem.createChoice('はじめてお問い合わせ', pageJukuInfo)
  ]);
  // 既存顧客: 既存ID + 申込種別 → コンテンツへジャンプ
  pageExistingId.setGoToPage(pageContent);
  // ページ3: 申込種別の分岐（お申込→フル入力、体験→簡易入力）
  newApplicationType.setChoices([
    newApplicationType.createChoice('お申込', pageJukuFull),
    newApplicationType.createChoice('体験', pageJukuTrial)
  ]);
  // 体験ルート: 本社所在地の後 → コンテンツへジャンプ
  pageAddressTrial.setGoToPage(pageContent);

  form.addSectionHeaderItem()
    .setTitle('申込コンテンツ・教材')
    .setHelpText(
      'ご利用を希望されるコンテンツ・教材をすべてお選びください。\n' +
      '詳細は総合パンフレットをご参照ください。\n' +
      '契約後の追加申込も可能です。'
    );

  // --- eduplus+（エデュプラス）---
  form.addMultipleChoiceItem()
    .setTitle('eduplus+（エデュプラス）教科書準拠映像教材【小・中・高】')
    .setChoiceValues([
      '申込（パックを下記で選択）',
      '体験',
      '希望しない'
    ]);

  form.addMultipleChoiceItem()
    .setTitle('eduplus+ パック選択（申込希望の方）')
    .setHelpText('申込を希望される方はパックをお選びください。')
    .setChoiceValues([
      'フルパック ★おススメ',
      '小学生パック',
      '高校受験パック',
      '高校生パック',
      '英検対策パック',
      '講習パック'
    ]);

  // --- BUNRI VICTORY ---
  form.addCheckboxItem()
    .setTitle('BUNRI VICTORY（文理ヴィクトリー）')
    .setChoiceValues([
      'BUNRI VICTORY スタンダードコース',
      'BUNRI VICTORY 文理スクールコース（おまかせコース）',
      'BUNRI VICTORY 難関大・医学部受験コース',
      'BUNRI VICTORY 体験・詳細'
    ]);

  form.addCheckboxItem()
    .setTitle('カルチャーキッズ')
    .setChoiceValues([
      'マインクラフトコース',
      'ゲームクリエイターズコース',
      'そろばん教室',
      '美文字キッズ教室',
      '習字の筆っこ',
      '算数・国語・英語教室',
      '100万人の速読',
      '思考力教材',
      '幼児教育・右脳開発教材',
      'スマイル将棋',
      '全国学力向上テスト',
      '100万人の速読（単独契約）'
    ]);

  // ============================================================
  // 協会入会 分岐ページ
  // ============================================================
  var pageAssociationCheck = form.addPageBreakItem().setTitle('協会入会確認');

  var associationCheckItem = form.addMultipleChoiceItem()
    .setTitle('対象コンテンツの選択確認')
    .setHelpText(
      '以下のコンテンツを選択された場合、一般社団法人 ちいさな成功体験推進協会への入会が必須です。\n\n' +
      '【対象コンテンツ】\n' +
      '・マインクラフトコース\n' +
      '・美文字キッズ教室\n' +
      '・習字の筆っこ\n' +
      '・算数・国語・英語教室\n\n' +
      '上記のいずれかを選択されましたか？'
    )
    .setRequired(true);
  // ※分岐設定は後で行う

  // ============================================================
  // 協会入会ページ（対象コンテンツ選択者のみ）
  // ============================================================
  var pageAssociation = form.addPageBreakItem().setTitle('協会入会申込');

  form.addSectionHeaderItem()
    .setTitle('一般社団法人 ちいさな成功体験推進協会 への入会について')
    .setHelpText(
      '以下のコンテンツをお申込みの場合、一般社団法人 ちいさな成功体験推進協会への入会が必須となります。\n' +
      '対象コンテンツを選択された時点で、協会への入会申込も同時に行われます。\n\n' +
      '【対象コンテンツ】\n' +
      '・マインクラフトコース\n' +
      '・美文字キッズ教室\n' +
      '・習字の筆っこ\n' +
      '・算数・国語・英語教室\n\n' +
      '【協会費用】\n' +
      '・入会金: 10,000円（税別）\n' +
      '・月会費: 1,000円/月（税別）\n' +
      '※2教場目以降は1教場につき月会費が1,000円追加\n\n' +
      '※入会規定により、1年以上教育事業に携わっていること又は理事からの推薦が必要になります。'
    );

  // --- 入会申込書 ---
  form.addSectionHeaderItem()
    .setTitle('協会 入会申込情報')
    .setHelpText('対象コンテンツを選択された方はご記入ください。');

  form.addMultipleChoiceItem()
    .setTitle('会員種別')
    .setChoiceValues(['一般会員', '賛助会員']);

  form.addTextItem()
    .setTitle('【協会】社名');

  form.addTextItem()
    .setTitle('【協会】社名（フリガナ）');

  form.addTextItem()
    .setTitle('【協会】所在地 郵便番号')
    .setHelpText('例：000-0000');

  form.addTextItem()
    .setTitle('【協会】所在地');

  form.addTextItem()
    .setTitle('【協会】所在地（フリガナ）');

  form.addTextItem()
    .setTitle('【協会】電話番号');

  form.addTextItem()
    .setTitle('【協会】FAX番号');

  form.addTextItem()
    .setTitle('【協会】ご利用教場名');

  form.addTextItem()
    .setTitle('【協会】教場メールアドレス')
    .setValidation(FormApp.createTextValidation()
      .requireTextIsEmail()
      .build());

  form.addTextItem()
    .setTitle('【協会】HPアドレス');

  form.addTextItem()
    .setTitle('【協会】責任者名');

  form.addTextItem()
    .setTitle('【協会】責任者名（フリガナ）');

  form.addTextItem()
    .setTitle('【協会】責任者 役職');

  form.addParagraphTextItem()
    .setTitle('【協会】代表者略歴')
    .setHelpText('教育事業の経歴を年月と合わせてご記入ください。\n例：\n2015年4月 ○○学習塾 開業\n2018年10月 △△教室 開設');

  form.addTextItem()
    .setTitle('【協会】推薦理事名')
    .setHelpText('理事からの推薦がある場合はご記入ください。');

  // --- 教室登録申請 ---
  form.addSectionHeaderItem()
    .setTitle('教室登録申請')
    .setHelpText('協会への入会に伴い、教室の登録申請が必要です。');

  form.addTextItem()
    .setTitle('【検定】教室所在地 郵便番号');

  form.addTextItem()
    .setTitle('【検定】教室所在地');

  form.addTextItem()
    .setTitle('【検定】電話番号');

  form.addTextItem()
    .setTitle('【検定】FAX番号');

  form.addTextItem()
    .setTitle('【検定】eメール')
    .setValidation(FormApp.createTextValidation()
      .requireTextIsEmail()
      .build());

  form.addTextItem()
    .setTitle('【検定】教室名');

  form.addParagraphTextItem()
    .setTitle('申込コンテンツに関する備考')
    .setHelpText('ご不明点やご要望があればご記入ください。');

  // ============================================================
  // 送信完了ページ（協会入会不要の方はここで終了）
  // ============================================================
  var pageEnd = form.addPageBreakItem().setTitle('入力完了');
  pageEnd.setGoToPage(FormApp.PageNavigationType.SUBMIT);

  // ============================================================
  // 分岐設定: 対象コンテンツ選択確認
  // ============================================================
  associationCheckItem.setChoices([
    associationCheckItem.createChoice('はい（協会入会が必要なコンテンツを選択した）', pageAssociation),
    associationCheckItem.createChoice('いいえ（対象コンテンツは選択していない）', pageEnd)
  ]);

  // フォームURLをログに出力
  Logger.log('========================================');
  Logger.log('フォームが作成されました！');
  Logger.log('編集用URL: ' + form.getEditUrl());
  Logger.log('回答用URL: ' + form.getPublishedUrl());
  Logger.log('========================================');
  Logger.log('');
  Logger.log('次に setupFormTrigger() を実行して、フォーム送信時の自動処理を設定してください。');

  // フォームIDをスクリプトプロパティに保存（トリガー設定用）
  PropertiesService.getScriptProperties().setProperty('FORM_ID', form.getId());

  return form;
}


// ============================================================
// Step 2: フォーム送信トリガーの設定
// ============================================================
function setupFormTrigger() {
  var formId = PropertiesService.getScriptProperties().getProperty('CONTRACT_FORM_ID') ||
               PropertiesService.getScriptProperties().getProperty('FORM_ID');
  if (!formId) {
    Logger.log('エラー: 先に createContractForm() を実行してください。');
    return;
  }

  // 既存トリガーを削除（重複防止）
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === 'onFormSubmit') {
      ScriptApp.deleteTrigger(triggers[i]);
    }
  }

  // 正式契約フォームのトリガー
  ScriptApp.newTrigger('onFormSubmit')
    .forForm(formId)
    .onFormSubmit()
    .create();

  Logger.log('フォーム送信トリガーを設定しました。');
  Logger.log('フォーム送信時に自動的に既存データ照合 → 新規登録 or 申込種別変更 が行われます。');
}


// ============================================================
// フォーム送信時の自動処理
// ============================================================
function onFormSubmit(e) {
  var responses = e.response.getItemResponses();
  var formData = {};

  // フォーム回答をオブジェクトに変換
  for (var i = 0; i < responses.length; i++) {
    var title = responses[i].getItem().getTitle();
    var answer = responses[i].getResponse();
    formData[title] = answer;
  }
  formData['メールアドレス'] = e.response.getRespondentEmail();
  formData['タイムスタンプ'] = new Date();

  // 既存データの照合
  var masterSS = SpreadsheetApp.openById(MASTER_SPREADSHEET_ID);
  var masterSheet = getSheetByGid_(masterSS, MASTER_SHEET_GID);

  if (!masterSheet) {
    Logger.log('エラー: マスターシートが見つかりません。GID: ' + MASTER_SHEET_GID);
    return;
  }

  var existingId = formData['既存ID（既にIDをお持ちの場合）'] || '';
  var jukuName = formData['塾名'] || '';
  var applicationType = formData['お客様情報確認'] || '';

  // 会員種別の変換: フォーム表記 → らくらく表記
  var memberType = '';
  if (applicationType === '現在利用中又は以前に利用していた') {
    memberType = 'WEB（申込）';
  } else if (applicationType === 'はじめてお問い合わせ') {
    memberType = 'TEL（体験）';
  }

  var matchResult = findExistingRecord_(masterSheet, existingId, jukuName);

  if (matchResult.found) {
    // ========================================
    // 既存あり → スキップ（既に登録済み）
    // ========================================
    var logCol = findOrCreateLogColumn_(masterSheet);
    masterSheet.getRange(matchResult.row, logCol).setValue(
      Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyy/MM/dd HH:mm') +
      ' フォーム送信あり → 登録済みのためスキップ'
    );

    Logger.log('既存レコード発見 → 登録済みのためスキップしました。');
    Logger.log('  対象: 行 ' + matchResult.row + ' / ' + matchResult.matchedBy + ': ' + matchResult.matchedValue);

    // 通知メール送信
    sendNotification_(
      '【らくらく】登録済みのためスキップ',
      '既存顧客からのフォーム送信がありましたが、既に登録済みのためスキップしました。\n\n' +
      '塾名: ' + jukuName + '\n' +
      '既存ID: ' + existingId + '\n' +
      '照合方法: ' + matchResult.matchedBy + '\n' +
      '対象行: ' + matchResult.row
    );

  } else {
    // ========================================
    // 既存なし → 新規登録行を作成
    // ========================================
    var newRow = buildNewRow_(formData, memberType);
    masterSheet.appendRow(newRow);

    var lastRow = masterSheet.getLastRow();

    // 処理ステータス列に記録
    var logCol = findOrCreateLogColumn_(masterSheet);
    masterSheet.getRange(lastRow, logCol).setValue(
      Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyy/MM/dd HH:mm') +
      ' 新規登録（要らくらく登録）'
    );

    Logger.log('新規レコード → 登録行を作成しました。');
    Logger.log('  塾名: ' + jukuName);
    Logger.log('  会員種別: ' + memberType);

    // 通知メール送信
    sendNotification_(
      '【らくらく】新規登録が必要です',
      '新規顧客のフォーム送信がありました。らくらくへの登録をお願いします。\n\n' +
      '塾名: ' + jukuName + '\n' +
      '塾名（ヨミ）: ' + (formData['塾名（ヨミ）'] || '') + '\n' +
      '代表者名: ' + (formData['代表者名'] || '') + '\n' +
      '電話番号: ' + (formData['法人 電話番号'] || '') + '\n' +
      '会員種別: ' + memberType + '\n' +
      '申込コンテンツ: ' + getContentSelections_(formData)
    );
  }
}


// ============================================================
// ヘルパー関数
// ============================================================

/**
 * GIDでシートを検索
 */
function getSheetByGid_(ss, gid) {
  var sheets = ss.getSheets();
  for (var i = 0; i < sheets.length; i++) {
    if (sheets[i].getSheetId() === gid) {
      return sheets[i];
    }
  }
  return null;
}

/**
 * 既存レコードを検索（既存ID → 塾名 の優先順で照合）
 */
function findExistingRecord_(sheet, existingId, jukuName) {
  var data = sheet.getDataRange().getValues();

  // データ行は3行目以降（Row1=らくらくヘッダー, Row2=フォームヘッダー）
  for (var i = 2; i < data.length; i++) {
    // 既存IDで照合（優先）
    if (existingId && String(data[i][COL_EXISTING_ID]).trim() === String(existingId).trim()) {
      return {
        found: true,
        row: i + 1, // 1始まり
        matchedBy: '既存ID',
        matchedValue: existingId
      };
    }
  }

  // 塾名で照合（IDが空または未一致の場合）
  for (var i = 2; i < data.length; i++) {
    if (jukuName && String(data[i][COL_JUKU_NAME]).trim() === String(jukuName).trim()) {
      return {
        found: true,
        row: i + 1,
        matchedBy: '塾名',
        matchedValue: jukuName
      };
    }
  }

  return { found: false };
}

/**
 * 新規登録行のデータを構築（スプレッドシートのRow2ヘッダー順）
 */
function buildNewRow_(formData, memberType) {
  var timestamp = Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyy/MM/dd HH:mm:ss');

  return [
    timestamp,                                          // タイムスタンプ
    formData['メールアドレス'] || '',                     // メールアドレス
    formData['既存ID（既にIDをお持ちの場合）'] || '',      // 既存ＩＤ
    '',                                                  // 生徒ID 家族コード（システム採番）
    '',                                                  // 生徒ID生徒コード（システム採番）
    formData['塾名（ヨミ）'] || '',                       // 塾名(ヨミ)
    formData['塾名'] || '',                              // 塾名
    '',                                                  // 注意マーク
    formData['窓口ご担当者様 性別'] || '',                 // 窓口担当者様性別
    formData['代表者名'] || '',                           // 代表者名
    formData['請求書宛名（ヨミ）'] || '',                  // 請求書宛名ヨミ
    formData['代表者名（ヨミ）'] || '',                    // 代表者名ヨミ
    '',                                                  // ※空欄
    '小',                                                // ①システム上「小」
    '1',                                                 // ②システム上「1」
    '2000/1/1',                                          // ③2000/1/1
    '',                                                  // 和暦
    '',                                                  // 和暦年
    formData['名大SKY担当者'] || '',                      // 名大SKY担当者
    formData['請求書宛名（会社名）'] || '',                // 請求書宛名(会社名)
    formData['販売代理店'] || '',                          // 販売代理店
    formData['本社所在地 郵便番号'] || '',                 // 本社所在地郵便番号
    formData['本社所在地 住所'] || '',                     // 本社所在地住所
    formData['法人 電話番号'] || '',                       // 法人電話番号
    formData['法人 FAX番号'] || '',                       // 法人ファックス番号
    formData['窓口ご担当者 電話番号'] || '',               // 窓口担当者様 電話番号
    formData['窓口ご担当者 メールアドレス'] || '',          // 窓口担当者 メールアドレス
    formData['法人 メールアドレス'] || '',                  // 法人メールアドレス
    '',                                                  // メールアドレス３
    '',                                                  // マイページログインパスワード（後で設定）
    '',                                                  // eduplusログインパスワード（後で設定）
    memberType,                                          // 申込→WEB・体験→TEL
    '',                                                  // 退会日
    Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyy/MM/dd'), // 入会日
    '生徒',                                              // ④システム上「生徒」
    '',                                                  // 家族コード（システム採番）
    formData['口座名義（漢字）'] || '',                    // 氏名（BK名義）
    formData['口座名義（半角カナ）'] || '',                 // 氏名半角カナ
    formData['銀行コード'] || '',                          // 銀行コード
    formData['銀行名'] || '',                             // 銀行名
    formData['支店コード'] || '',                          // 支店コード
    formData['支店名'] || '',                             // 支店名
    formData['預金種別'] || '',                            // 預金種別
    formData['口座番号'] || '',                            // 口座番号
    '',                                                  // 名義
    formData['引落開始月'] || '',                          // 引落開始月
    formData['会社（法人）or 個人事業主'] || '',            // 会社（法人） or 個人事業主
    formData['銀行口座登録をしますか？'] === 'する'
      ? '銀行登録' : '利用者情報の登録',                   // 利用者情報登録 OR 銀行登録
    formData['代表者 役職'] || '',                         // 代表者役職
    formData['代表者 役職（ヨミ）'] || '',                  // 代表者役職ヨミ
    formData['本社所在地 住所（ヨミ）'] || '',              // 本社所在地住所ヨミ
    formData['窓口ご担当者名（ヨミ）'] || '',               // 窓口担当者名ヨミ
    formData['窓口ご担当者 役職'] || '',                    // 窓口担当者 役職
    formData['窓口ご担当者 役職（ヨミ）'] || '',            // 窓口担当者 役職ヨミ
    formData['塾（本部）所在地 郵便番号'] || '',            // 塾（本部）所在地郵便番号
    formData['塾（本部）所在地 住所'] || '',                // 塾（本部）所在地住所
    formData['塾（本部）所在地 住所（ヨミ）'] || '',        // 塾（本部）所在地住所ヨミ
    formData['塾（本部）電話番号'] || '',                   // 塾（本部）電話番号
    formData['塾（本部）FAX番号'] || '',                   // 塾（本部）ファックス番号
    formData['塾（本部）メールアドレス'] || '',             // 塾（本部）メールアドレス
    formData['請求書送付先名'] || '',                      // 請求書送付先名
    formData['請求書送付先名（ヨミ）'] || '',               // 請求書送付先名ヨミ
    '',                                                  // 請求書送付先名ヨミ（重複列）
    '',                                                  // 空列
    formData['経理ご担当者名'] || '',                      // 経理ご担当者名
    formData['経理ご担当者名（ヨミ）'] || '',               // 経理ご担当者名ヨミ
    formData['経理ご担当者 役職'] || '',                    // 経理ご担当者役職
    formData['経理ご担当者 役職（ヨミ）'] || '',            // 経理ご担当者役職ヨミ
    formData['経理ご担当者 電話番号'] || '',                // 経理ご担当者電話番号
    formData['経理ご担当者 メールアドレス'] || '',           // 経理ご担当者メールアドレス
    formData['銀行口座登録をしますか？'] || 'しない',       // ⑤銀行口座登録もしますか？
    formData['名大SKY担当者'] || '',                       // 名大SKY担当者
    formData['販売代理店担当者'] || '',                     // 販売代理店担当者
    formData['お客様情報確認'] || '',                            // 申込・体験
    '',                                                  // マイページログインパスワード
    formData['代表者名'] || '',                            // 代表者名
    formData['代表者名（ヨミ）'] || '',                     // 代表者名ヨミ
    ''                                                   // 生徒氏名ローマ字
  ];
}

/**
 * 処理ログ列を検索または作成
 */
function findOrCreateLogColumn_(sheet) {
  var headers = sheet.getRange(2, 1, 1, sheet.getLastColumn()).getValues()[0];
  for (var i = 0; i < headers.length; i++) {
    if (headers[i] === '処理ログ') {
      return i + 1;
    }
  }
  // なければ作成
  var newCol = sheet.getLastColumn() + 1;
  sheet.getRange(1, newCol).setValue('処理ログ');
  sheet.getRange(2, newCol).setValue('処理ログ');
  return newCol;
}

/**
 * 選択されたコンテンツを一覧テキストに変換
 */
function getContentSelections_(formData) {
  var categories = ['映像教材', 'カルチャーキッズ（プログラミング）', 'カルチャーキッズ（学習・能力開発）', '管理システム・その他'];
  var selections = [];

  for (var i = 0; i < categories.length; i++) {
    var val = formData[categories[i]];
    if (val) {
      if (Array.isArray(val)) {
        selections = selections.concat(val);
      } else {
        selections.push(val);
      }
    }
  }

  return selections.length > 0 ? selections.join(', ') : '（未選択）';
}

/**
 * 通知メール送信
 */
function sendNotification_(subject, body) {
  if (!NOTIFY_EMAIL) return;

  try {
    MailApp.sendEmail({
      to: NOTIFY_EMAIL,
      subject: subject,
      body: body
    });
  } catch (e) {
    Logger.log('通知メール送信エラー: ' + e.message);
  }
}
