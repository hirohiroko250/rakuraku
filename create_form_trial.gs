/**
 * 【名大SKY】体験申込フォーム
 */
function createTrialForm() {
  var form = FormApp.create('名大SKY コンテンツ体験申込書');
  form.setDescription(
    '名大SKYコンテンツの体験をご希望の塾様はこちらにご記入ください。'
  );
  form.setConfirmationMessage(
    'ご入力ありがとうございます。\n' +
    '体験のご案内を別途ご連絡いたします。'
  );
  form.setCollectEmail(true);

  // ============================================================
  // ページ1: 塾・教室情報
  // ============================================================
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
  // ページ2: 代表者情報
  // ============================================================
  form.addPageBreakItem().setTitle('代表者情報');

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
  // ページ3: 本社所在地
  // ============================================================
  form.addPageBreakItem().setTitle('本社所在地');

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
    .setHelpText('法人の代表メールアドレス')
    .setRequired(true)
    .setValidation(FormApp.createTextValidation()
      .requireTextIsEmail()
      .build());

  // ============================================================
  // ページ4: 体験したいコンテンツ選択
  // ============================================================
  form.addPageBreakItem().setTitle('体験コンテンツ選択');

  form.addSectionHeaderItem()
    .setTitle('体験したいコンテンツ')
    .setHelpText('体験をご希望のコンテンツをすべてお選びください。');

  // eduplus+
  form.addCheckboxItem()
    .setTitle('映像教材')
    .setChoiceValues([
      'eduplus+（エデュプラス）体験希望'
    ]);

  // BUNRI VICTORY
  form.addCheckboxItem()
    .setTitle('BUNRI VICTORY（文理ヴィクトリー）')
    .setChoiceValues([
      'BUNRI VICTORY 体験・詳細希望'
    ]);

  // カルチャーキッズ
  form.addCheckboxItem()
    .setTitle('カルチャーキッズ')
    .setChoiceValues([
      'マインクラフトコース', 'ゲームクリエイターズコース', 'そろばん教室',
      '美文字キッズ教室', '習字の筆っこ', '算数・国語・英語教室',
      '100万人の速読', '思考力教材', '幼児教育・右脳開発教材',
      'スマイル将棋', '全国学力向上テスト'
    ]);

  form.addParagraphTextItem()
    .setTitle('備考・ご要望')
    .setHelpText('体験に関するご質問やご要望があればご自由にご記入ください。');

  // フォームID保存
  PropertiesService.getScriptProperties().setProperty('TRIAL_FORM_ID', form.getId());

  Logger.log('========================================');
  Logger.log('体験申込フォームが作成されました！');
  Logger.log('編集URL: ' + form.getEditUrl());
  Logger.log('回答URL: ' + form.getPublishedUrl());
  Logger.log('========================================');

  return form;
}
