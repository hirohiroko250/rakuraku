/**
 * 【名大SKY】正式契約フォーム
 */
function createContractForm() {
  var form = FormApp.create('名大SKY コンテンツ正式申込書');
  form.setDescription(
    '名大SKYコンテンツの正式お申込み用フォームです。\n' +
    '必要事項をご記入ください。'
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
  // ページ2: 既存ID入力（既存顧客のみ）
  // ============================================================
  var pageExistingId = form.addPageBreakItem().setTitle('既存ID入力');

  form.addTextItem()
    .setTitle('既存ID')
    .setHelpText(
      '現在ご利用中のらくらくIDをご記入ください。\n' +
      '※IDが不明な場合は空欄で構いません。'
    );

  // ============================================================
  // ページ3: 塾・教室情報（新規）
  // ============================================================
  var pageJukuInfo = form.addPageBreakItem().setTitle('塾・教室情報');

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
  // ページ4: 代表者情報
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
  // ページ5: 本社所在地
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
  // ページ6: 塾（本部）所在地
  // ============================================================
  form.addPageBreakItem().setTitle('塾（本部）所在地');

  form.addSectionHeaderItem()
    .setHelpText('本社所在地と塾の所在地が異なる場合のみご記入ください。同じ場合は空欄で構いません。');

  form.addTextItem().setTitle('塾（本部）所在地 郵便番号');
  form.addTextItem().setTitle('塾（本部）所在地 住所');
  form.addTextItem().setTitle('塾（本部）所在地 住所（ヨミ）');
  form.addTextItem().setTitle('塾（本部）電話番号');
  form.addTextItem().setTitle('塾（本部）FAX番号');
  form.addTextItem().setTitle('塾（本部）メールアドレス')
    .setValidation(FormApp.createTextValidation().requireTextIsEmail().build());

  // ============================================================
  // ページ7: 窓口ご担当者情報
  // ============================================================
  form.addPageBreakItem().setTitle('窓口ご担当者情報');

  form.addSectionHeaderItem()
    .setHelpText('名大SKYとの連絡窓口となるご担当者様の情報をご入力ください。');

  form.addMultipleChoiceItem()
    .setTitle('窓口ご担当者様 性別')
    .setChoiceValues(['男', '女'])
    .setRequired(true);

  form.addTextItem().setTitle('窓口ご担当者名');
  form.addTextItem().setTitle('窓口ご担当者名（ヨミ）');
  form.addTextItem().setTitle('窓口ご担当者 役職');
  form.addTextItem().setTitle('窓口ご担当者 役職（ヨミ）');

  form.addTextItem()
    .setTitle('窓口ご担当者 電話番号')
    .setRequired(true);

  form.addTextItem()
    .setTitle('窓口ご担当者 メールアドレス')
    .setRequired(true)
    .setValidation(FormApp.createTextValidation().requireTextIsEmail().build());

  // ============================================================
  // ページ8: 請求書情報
  // ============================================================
  form.addPageBreakItem().setTitle('請求書情報');

  form.addSectionHeaderItem()
    .setHelpText('請求書の送付先をお選びください。');

  form.addMultipleChoiceItem()
    .setTitle('請求書送付先')
    .setChoiceValues(['本社所在地に送付', '塾（本部）所在地に送付', 'その他（下記に記入）'])
    .setRequired(true);

  form.addTextItem()
    .setTitle('請求書宛名（会社名）')
    .setRequired(true);

  form.addTextItem()
    .setTitle('請求書宛名（ヨミ）')
    .setRequired(true);

  form.addSectionHeaderItem()
    .setTitle('「その他」を選択された場合のみご記入ください');

  form.addTextItem().setTitle('請求書送付先名');
  form.addTextItem().setTitle('請求書送付先名（ヨミ）');
  form.addTextItem().setTitle('請求書送付先 郵便番号');
  form.addTextItem().setTitle('請求書送付先 住所');
  form.addTextItem().setTitle('請求書送付先 電話番号');

  // ============================================================
  // ページ9: 経理ご担当者情報
  // ============================================================
  form.addPageBreakItem().setTitle('経理ご担当者情報');

  form.addSectionHeaderItem()
    .setHelpText('経理に関するご連絡先をご入力ください（任意）。');

  form.addTextItem().setTitle('経理ご担当者名');
  form.addTextItem().setTitle('経理ご担当者名（ヨミ）');
  form.addTextItem().setTitle('経理ご担当者 役職');
  form.addTextItem().setTitle('経理ご担当者 役職（ヨミ）');
  form.addTextItem().setTitle('経理ご担当者 電話番号');
  form.addTextItem().setTitle('経理ご担当者 メールアドレス')
    .setValidation(FormApp.createTextValidation().requireTextIsEmail().build());

  // ============================================================
  // コンテンツ選択（全員共通）
  // ============================================================
  var pageContent = form.addPageBreakItem().setTitle('申込コンテンツ・教材');

  // ページ分岐設定
  applicationTypeItem.setChoices([
    applicationTypeItem.createChoice('現在利用中又は以前に利用していた', pageExistingId),
    applicationTypeItem.createChoice('はじめてお問い合わせ', pageJukuInfo)
  ]);
  pageExistingId.setGoToPage(pageContent);

  form.addSectionHeaderItem()
    .setTitle('申込コンテンツ・教材')
    .setHelpText('ご利用を希望されるコンテンツ・教材をすべてお選びください。');

  // eduplus+
  form.addMultipleChoiceItem()
    .setTitle('eduplus+（エデュプラス）教科書準拠映像教材【小・中・高】')
    .setChoiceValues(['申込（パックを下記で選択）', '希望しない']);

  form.addMultipleChoiceItem()
    .setTitle('eduplus+ パック選択（申込の方）')
    .setHelpText('パックをお選びください。')
    .setChoiceValues([
      'フルパック ★おススメ', '小学生パック', '高校受験パック',
      '高校生パック', '英検対策パック', '講習パック'
    ]);

  form.addTextItem()
    .setTitle('eduplus+ 利用開始希望月')
    .setHelpText('例：2026年4月');

  // BUNRI VICTORY
  form.addCheckboxItem()
    .setTitle('BUNRI VICTORY（文理ヴィクトリー）')
    .setChoiceValues([
      'BUNRI VICTORY スタンダードコース',
      'BUNRI VICTORY 文理スクールコース（おまかせコース）',
      'BUNRI VICTORY 難関大・医学部受験コース'
    ]);

  form.addTextItem()
    .setTitle('BUNRI VICTORY 利用開始希望月')
    .setHelpText('例：2026年4月');

  // カルチャーキッズ（各コースごとに利用開始希望月）
  form.addSectionHeaderItem()
    .setTitle('カルチャーキッズ')
    .setHelpText('申込するコンテンツにチェックを入れ、それぞれの利用開始希望月をご記入ください。\nコンテンツごとに異なる月を指定できます。');

  form.addCheckboxItem()
    .setTitle('マインクラフトコース')
    .setChoiceValues(['申込する']);
  form.addTextItem().setTitle('マインクラフトコース 利用開始希望月').setHelpText('例：2026年4月');

  form.addCheckboxItem()
    .setTitle('ゲームクリエイターズコース')
    .setChoiceValues(['申込する']);
  form.addTextItem().setTitle('ゲームクリエイターズコース 利用開始希望月').setHelpText('例：2026年4月');

  form.addCheckboxItem()
    .setTitle('そろばん教室')
    .setChoiceValues(['申込する']);
  form.addTextItem().setTitle('そろばん教室 利用開始希望月').setHelpText('例：2026年4月');

  form.addCheckboxItem()
    .setTitle('美文字キッズ教室')
    .setChoiceValues(['申込する']);
  form.addTextItem().setTitle('美文字キッズ教室 利用開始希望月').setHelpText('例：2026年4月');

  form.addCheckboxItem()
    .setTitle('習字の筆っこ')
    .setChoiceValues(['申込する']);
  form.addTextItem().setTitle('習字の筆っこ 利用開始希望月').setHelpText('例：2026年4月');

  form.addCheckboxItem()
    .setTitle('算数・国語・英語教室')
    .setChoiceValues(['申込する']);
  form.addTextItem().setTitle('算数・国語・英語教室 利用開始希望月').setHelpText('例：2026年4月');

  form.addCheckboxItem()
    .setTitle('100万人の速読')
    .setChoiceValues(['申込する']);
  form.addTextItem().setTitle('100万人の速読 利用開始希望月').setHelpText('例：2026年4月');

  form.addCheckboxItem()
    .setTitle('思考力教材')
    .setChoiceValues(['申込する']);
  form.addTextItem().setTitle('思考力教材 利用開始希望月').setHelpText('例：2026年4月');

  form.addCheckboxItem()
    .setTitle('幼児教育・右脳開発教材')
    .setChoiceValues(['申込する']);
  form.addTextItem().setTitle('幼児教育・右脳開発教材 利用開始希望月').setHelpText('例：2026年4月');

  form.addCheckboxItem()
    .setTitle('スマイル将棋')
    .setChoiceValues(['申込する']);
  form.addTextItem().setTitle('スマイル将棋 利用開始希望月').setHelpText('例：2026年4月');

  form.addCheckboxItem()
    .setTitle('全国学力向上テスト')
    .setChoiceValues(['申込する']);
  form.addTextItem().setTitle('全国学力向上テスト 利用開始希望月').setHelpText('例：2026年4月');

  form.addCheckboxItem()
    .setTitle('100万人の速読（単独契約）')
    .setChoiceValues(['申込する']);
  form.addTextItem().setTitle('100万人の速読（単独契約）利用開始希望月').setHelpText('例：2026年4月');

  form.addParagraphTextItem()
    .setTitle('申込コンテンツに関する備考');

  // ============================================================
  // 協会入会確認（自動案内）
  // ============================================================
  var pageAssociationCheck = form.addPageBreakItem().setTitle('一般社団法人 ちいさな成功体験推進協会');

  form.addSectionHeaderItem()
    .setTitle('協会入会について')
    .setHelpText(
      '以下のコンテンツをお申込みの場合、一般社団法人 ちいさな成功体験推進協会への入会が必須です。\n\n' +
      '【対象コンテンツ】\n・マインクラフトコース\n・美文字キッズ教室\n・習字の筆っこ\n・算数・国語・英語教室\n\n' +
      '上記のいずれかをお申込みされた方は「入会申込に進む」を選択してください。'
    );

  var associationCheckItem = form.addMultipleChoiceItem()
    .setTitle('協会入会')
    .setRequired(true);

  // 協会入会ページ
  var pageAssociation = form.addPageBreakItem().setTitle('協会入会申込');

  form.addSectionHeaderItem()
    .setTitle('一般社団法人 ちいさな成功体験推進協会 への入会について')
    .setHelpText(
      '対象コンテンツを選択された時点で、協会への入会申込も同時に行われます。\n\n' +
      '【協会費用】\n・入会金: 10,000円（税別）\n・月会費: 1,000円/月（税別）\n' +
      '※2教場目以降は1教場につき月会費が1,000円追加\n' +
      '※入会規定により、1年以上教育事業に携わっていること又は理事からの推薦が必要になります。'
    );

  // 協会入会フォーム項目
  form.addMultipleChoiceItem().setTitle('会員種別').setChoiceValues(['一般会員', '賛助会員']);
  form.addTextItem().setTitle('【協会】社名');
  form.addTextItem().setTitle('【協会】社名（フリガナ）');
  form.addTextItem().setTitle('【協会】所在地 郵便番号');
  form.addTextItem().setTitle('【協会】所在地');
  form.addTextItem().setTitle('【協会】所在地（フリガナ）');
  form.addTextItem().setTitle('【協会】電話番号');
  form.addTextItem().setTitle('【協会】FAX番号');
  form.addTextItem().setTitle('【協会】ご利用教場名');
  form.addTextItem().setTitle('【協会】教場メールアドレス')
    .setValidation(FormApp.createTextValidation().requireTextIsEmail().build());
  form.addTextItem().setTitle('【協会】HPアドレス');
  form.addTextItem().setTitle('【協会】責任者名');
  form.addTextItem().setTitle('【協会】責任者名（フリガナ）');
  form.addTextItem().setTitle('【協会】責任者 役職');
  form.addParagraphTextItem().setTitle('【協会】代表者略歴')
    .setHelpText('例：\n2015年4月 ○○学習塾 開業\n2018年10月 △△教室 開設');
  form.addTextItem().setTitle('【協会】推薦理事名');

  // 教室登録申請
  form.addSectionHeaderItem().setTitle('教室登録申請');
  form.addTextItem().setTitle('【検定】教室所在地 郵便番号');
  form.addTextItem().setTitle('【検定】教室所在地');
  form.addTextItem().setTitle('【検定】電話番号');
  form.addTextItem().setTitle('【検定】FAX番号');
  form.addTextItem().setTitle('【検定】eメール')
    .setValidation(FormApp.createTextValidation().requireTextIsEmail().build());
  form.addTextItem().setTitle('【検定】教室名');

  // 送信完了ページ
  var pageEnd = form.addPageBreakItem().setTitle('入力完了');
  pageEnd.setGoToPage(FormApp.PageNavigationType.SUBMIT);

  // 協会分岐設定
  associationCheckItem.setChoices([
    associationCheckItem.createChoice('入会申込に進む（対象コンテンツを申込した）', pageAssociation),
    associationCheckItem.createChoice('対象コンテンツは申込していない', pageEnd)
  ]);

  // フォームID保存
  PropertiesService.getScriptProperties().setProperty('CONTRACT_FORM_ID', form.getId());

  Logger.log('========================================');
  Logger.log('正式契約フォームが作成されました！');
  Logger.log('編集URL: ' + form.getEditUrl());
  Logger.log('回答URL: ' + form.getPublishedUrl());
  Logger.log('========================================');

  return form;
}
