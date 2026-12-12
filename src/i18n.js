/* paste-safe UI text (Japanese / English) */
var PS_TEXT = {
  ja: {
    title: 'paste-safe',
    tagline: 'AIに貼る前に、APIキーや個人情報を「ラベル」に置き換え、AIの返事を元に戻します。',
    privacy: 'このページは通信しません。対応表はこのタブのメモリだけにあり、閉じると消えます。',
    langLabel: '表示言語',
    s1: '① 元の文章を貼り付ける',
    s1Help: 'ログ、エラー、設定ファイル、メールの下書きなどをそのまま貼り付けてください。',
    inputPh: 'ここに貼り付け（例：エラーログ）',
    sample: 'サンプルを試す',
    maskBtn: 'マスクする（確認だけ）',
    s2: '② 置き換えた箇所を確認する',
    s2Help: '色のついた部分が置き換わります。クリックすると、その項目は隠さなくなります。隠し忘れがあれば、その文字を選んで「選択範囲を隠す」を押してください。',
    hideSel: '選択範囲を隠す',
    resetIgnore: '隠すのをやめた項目を元に戻す',
    outLabel: 'AIに貼る文章（このままコピーされます）',
    copyMasked: 'マスクしてコピー',
    checkNote: 'コピーする前に、残っている秘密情報がないか必ず目で確認してください。',
    s3: '③ AIの返事を貼り付ける',
    s3Help: 'AIの返事をそのまま貼り付けます。[EMAIL_1] のようなラベルが元の値に戻ります。',
    replyPh: 'ここにAIの返事を貼り付け',
    sampleReply: 'サンプルの返事を入れる',
    sampleReplyNote: 'サンプルの返事には、AIがラベルを書き換えた例・知らないラベル・返事に出てこないラベルをわざと入れています。',
    s4: '④ 元に戻した文章',
    copyRestored: '元に戻してコピー',
    advanced: '詳細設定（検出する種類・自分で決める言葉・ラベルの形）',
    catTitle: '検出する種類',
    cat_apikey: 'APIキー・トークン（xai- / sk- / ghp_ / AKIA / JWT / Bearer など）',
    cat_privatekey: '秘密鍵（BEGIN … PRIVATE KEY）',
    cat_password: 'パスワード（password=… や URL の user:pass@）',
    cat_email: 'メールアドレス',
    cat_phone: '電話番号（日本・海外）',
    cat_ip: 'IPアドレス・MACアドレス',
    cat_path: 'パソコンのユーザー名（C:\\Users\\名前 、/home/名前 など）',
    cat_postal: '郵便番号（〒や「郵便番号」の近く）',
    cat_mynumber: 'マイナンバー（12桁・検査用数字で確認）',
    cat_bank: '口座番号らしい7桁（「口座」「普通」などの近く）',
    cat_card: 'クレジットカード番号（Luhnチェックで確認）',
    cat_entropy: 'ランダムに見える長い文字列（「もしかして」の色で表示）',
    alwaysHide: 'いつも隠す言葉（1行に1つ。会社名・人の名前など）',
    neverHide: '隠さない言葉（1行に1つ）',
    styleLabel: 'ラベルの形',
    shield: '画面共有モード（画面上の元の値を ●●● で隠す）',
    clear: 'すべて消去（メモリ解放）',
    mem: function (n) { return '対応表：このタブのメモリ内だけ・' + n + '件'; },
    found: function (s) { return '見つけたもの：' + (s || 'なし'); },
    names: { apikey: 'APIキー', privatekey: '秘密鍵', password: 'パスワード', email: 'メール', phone: '電話', ip: 'IP/MAC', path: 'ユーザー名', postal: '郵便番号', mynumber: 'マイナンバー', bank: '口座', card: 'カード', maybe: 'もしかして', custom: 'いつも隠す', manual: '手動' },
    copied: 'コピーしました。',
    copyFail: 'コピーできませんでした。文章を選択したので、Ctrl+C（Macは ⌘+C）でコピーしてください。',
    nothingToMask: '①に文章を貼り付けてください。',
    nothingFound: '自動では何も見つかりませんでした。隠したい部分があれば、②で選んで「選択範囲を隠す」を押してください。',
    masked: function (n) { return n + '件を置き換えました。②で確認してください。'; },
    unmasked: function (v) { return '「' + v + '」を隠すのをやめました。'; },
    selectFirst: '②の上の欄で、隠したい文字をマウスで選んでから押してください。',
    manualAdded: function (v) { return '「' + v + '」を隠しました。'; },
    noReply: '③にAIの返事を貼り付けてください。',
    noMap: '対応表が空です（ページを開き直すと消えます）。①からもう一度マスクしてください。',
    restoredMsg: function (n) { return n + '件を元に戻しました。'; },
    repFixed: 'AIが書き換えていたラベル（直して戻しました）',
    repUnknown: '戻せなかったラベル（この対応表にありません。推測では戻しません）',
    repMissing: 'AIの返事に出てこなかったラベル（参考）',
    repOk: '戻せなかったラベルはありません。',
    cleared: 'すべて消去しました。対応表もメモリから消えました。',
    clearedClip: 'すべて消去しました。このページでコピーした内容も、クリップボードから消しました。',
    ignoredCount: function (n) { return '（' + n + '件）'; },
    hiddenValue: '●●●',
    discTitle: '免責',
    disc: 'paste-safe は現状のまま（as is）無保証で提供します。パターンによる検出は100%ではなく、見逃しや誤検出がありえます。技術、キーの形式、ルールは変わるため、絶対はありません。AIに貼り付ける前に、必ずご自身の目で結果を確認してください。本ツールの利用による損害、データの消失、APIキーなど秘密情報の漏えい、それらに起因する請求について、作者は一切責任を負いません。',
    footer: 'paste-safe v{v} ・ MITライセンス ・ github.com/proofgauge/paste-safe',
    tip: function (label, cat) { return label + '（' + cat + '）クリックで隠すのをやめる'; },
    sampleText: function (k) {
      return '[2026-12-12 10:15:42] ERROR 認証に失敗しました\n' +
        '  api_key=' + k + '\n' +
        '  担当: yamada.taro@example-shop.test / 090-1234-5678\n' +
        '  ログ: C:\\Users\\yamada\\projects\\shop\\app.log\n' +
        '  接続元IP: 192.168.10.25\n' +
        'メモ: マイナンバー 1234 5678 9018（総務省令の計算例で、実在しない番号です）\n' +
        '※このサンプルの値はすべて架空です。';
    },
    sampleReplyText: function (L) {
      return '原因は ' + L.key + ' の権限不足のようです。\n' +
        '1. ' + L.emailLower + ' さんに、キーの再発行を依頼してください。\n' +
        '2. 電話（' + L.phoneJp + '）で確認できる場合は、そちらが早いです。\n' +
        '3. ' + L.pathSpaced + ' のフォルダにある app.log を確認してください。\n' +
        '4. [NAME_1] さんにも共有しておくと安心です。';
    }
  },
  en: {
    title: 'paste-safe',
    tagline: 'Before you paste into an AI chat, swap API keys and personal info for labels. Then put the real values back into the AI\'s reply.',
    privacy: 'This page makes no network requests. The label table lives only in this tab\'s memory and is gone when you close it.',
    langLabel: 'Language',
    s1: '1. Paste your text',
    s1Help: 'Paste logs, errors, config files or a draft message as they are.',
    inputPh: 'Paste here (for example an error log)',
    sample: 'Try sample',
    maskBtn: 'Mask (preview only)',
    s2: '2. Check what will be hidden',
    s2Help: 'Colored parts will be replaced. Click one to stop hiding it. If something was missed, select it with the mouse and press "Hide selection".',
    hideSel: 'Hide selection',
    resetIgnore: 'Hide the items I un-hid again',
    outLabel: 'Text for the AI (copied exactly like this)',
    copyMasked: 'Mask & copy',
    checkNote: 'Before copying, always check with your own eyes that no secret is left.',
    s3: '3. Paste the AI\'s reply',
    s3Help: 'Paste the AI\'s reply as it is. Labels such as [EMAIL_1] turn back into the real values.',
    replyPh: 'Paste the AI\'s reply here',
    sampleReply: 'Insert sample reply',
    sampleReplyNote: 'The sample reply deliberately contains labels the AI changed, an unknown label, and a label the AI left out.',
    s4: '4. Restored text',
    copyRestored: 'Restore & copy',
    advanced: 'Advanced (what to detect, your own words, label style)',
    catTitle: 'What to detect',
    cat_apikey: 'API keys and tokens (xai- / sk- / ghp_ / AKIA / JWT / Bearer ...)',
    cat_privatekey: 'Private keys (BEGIN ... PRIVATE KEY)',
    cat_password: 'Passwords (password=... and user:pass@ in URLs)',
    cat_email: 'Email addresses',
    cat_phone: 'Phone numbers (Japan and international)',
    cat_ip: 'IP and MAC addresses',
    cat_path: 'Computer user names (C:\\Users\\name, /home/name ...)',
    cat_postal: 'Japanese postal codes (near 〒 or "postal code")',
    cat_mynumber: 'Japanese My Number (12 digits, check digit verified)',
    cat_bank: '7-digit bank-account-like numbers (near "口座", "account no.")',
    cat_card: 'Credit card numbers (Luhn check)',
    cat_entropy: 'Long random-looking strings (shown in the "maybe" color)',
    alwaysHide: 'Always hide (one per line: company names, people\'s names ...)',
    neverHide: 'Never hide (one per line)',
    styleLabel: 'Label style',
    shield: 'Screen-share mode (show ●●● instead of real values on screen)',
    clear: 'Clear everything (free memory)',
    mem: function (n) { return 'Label table: in this tab\'s memory only, ' + n + ' item' + (n === 1 ? '' : 's'); },
    found: function (s) { return 'Found: ' + (s || 'nothing'); },
    names: { apikey: 'API key', privatekey: 'private key', password: 'password', email: 'email', phone: 'phone', ip: 'IP/MAC', path: 'user name', postal: 'postal code', mynumber: 'My Number', bank: 'account', card: 'card', maybe: 'maybe', custom: 'always hide', manual: 'manual' },
    copied: 'Copied.',
    copyFail: 'Could not copy. The text is selected, so press Ctrl+C (Cmd+C on a Mac).',
    nothingToMask: 'Paste some text into step 1 first.',
    nothingFound: 'Nothing was found automatically. To hide something, select it in step 2 and press "Hide selection".',
    masked: function (n) { return n + ' item' + (n === 1 ? '' : 's') + ' replaced. Check them in step 2.'; },
    unmasked: function (v) { return 'Stopped hiding "' + v + '".'; },
    selectFirst: 'Select the text you want to hide in the upper box of step 2 first.',
    manualAdded: function (v) { return 'Now hiding "' + v + '".'; },
    noReply: 'Paste the AI\'s reply into step 3 first.',
    noMap: 'The label table is empty (it is erased when the page reloads). Mask your text again from step 1.',
    restoredMsg: function (n) { return n + ' label' + (n === 1 ? '' : 's') + ' restored.'; },
    repFixed: 'Labels the AI changed (fixed and restored)',
    repUnknown: 'Labels that could not be restored (not in this table; never guessed)',
    repMissing: 'Labels that did not appear in the reply (for your information)',
    repOk: 'No labels were left unrestored.',
    cleared: 'Everything was cleared, including the label table in memory.',
    clearedClip: 'Everything was cleared. What this page copied was also removed from the clipboard.',
    ignoredCount: function (n) { return '(' + n + ')'; },
    hiddenValue: '●●●',
    discTitle: 'Disclaimer',
    disc: 'paste-safe is provided "as is", without warranty of any kind. Pattern-based detection is never 100%: it can miss items or flag harmless text. Technology, key formats and rules change, so nothing is absolute. Always check the result with your own eyes before pasting it into an AI chat. The author accepts no liability for any damage, data loss, leaked API keys or other secrets, or any resulting claims.',
    footer: 'paste-safe v{v} · MIT License · github.com/proofgauge/paste-safe',
    tip: function (label, cat) { return label + ' (' + cat + ') click to stop hiding'; },
    sampleText: function (k) {
      return '[2026-12-12 10:15:42] ERROR authentication failed\n' +
        '  api_key=' + k + '\n' +
        '  owner: alex.morgan@example-shop.test / +1 (555) 010-4477\n' +
        '  log: /home/alex/projects/shop/app.log\n' +
        '  client ip: 192.168.10.25\n' +
        'note: Japanese My Number 1234 5678 9018 (the official calculation example, not a real number)\n' +
        'All values in this sample are made up.';
    },
    sampleReplyText: function (L) {
      return 'The error means ' + L.key + ' lacks permission.\n' +
        '1. Ask ' + L.emailLower + ' to issue a new key.\n' +
        '2. If you can call (' + L.phoneJp + '), that is faster.\n' +
        '3. Check app.log in the ' + L.pathSpaced + ' folder.\n' +
        '4. It may help to tell [NAME_1] too.';
    }
  }
};
