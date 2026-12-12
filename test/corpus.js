'use strict';
// Seeded synthetic corpus for measuring paste-safe. Every secret and personal detail here is FAKE and
// generated at run time from a fixed seed (nothing real, nothing stored in the repo as a literal token).
// Two template sets: "dev" (used while tuning the rules) and "heldout" (written separately and only
// measured after tuning). Both were written by the same author (Grok Bot), so held-out is not fully independent.

function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const AL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const UP = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const HEX = '0123456789abcdef';
const B64 = AL + '+/';

function makeGen(r) {
  const int = (a, b) => a + Math.floor(r() * (b - a + 1));
  const pick = (arr) => arr[Math.floor(r() * arr.length)];
  const str = (chars, n) => { let s = ''; for (let i = 0; i < n; i++) s += chars[Math.floor(r() * chars.length)]; return s; };
  // random mixed strings that always contain upper, lower and digits (like real keys)
  const key = (n) => { let s; do { s = str(AL, n); } while (!(/[A-Z].*[A-Z]/.test(s) && /[a-z].*[a-z]/.test(s) && /\d.*\d.*\d/.test(s))); return s; };
  const digits = (n) => str('0123456789', n);
  const luhnComplete = (body) => {
    let sum = 0, dbl = true;
    for (let i = body.length - 1; i >= 0; i--) { let x = +body[i]; if (dbl) { x *= 2; if (x > 9) x -= 9; } sum += x; dbl = !dbl; }
    return body + ((10 - (sum % 10)) % 10);
  };
  const myNumberCd = (d11) => { let s = 0; for (let n = 1; n <= 11; n++) { const p = +d11[11 - n]; s += p * (n <= 6 ? n + 1 : n - 5); } const m = s % 11; return m <= 1 ? 0 : 11 - m; };
  const first = ['taro', 'hanako', 'kenji', 'yui', 'alex', 'maria', 'chen', 'olivia', 'liam', 'sora', 'ren', 'emma', 'noah', 'aoi'];
  const last = ['yamada', 'sato', 'suzuki', 'tanaka', 'morgan', 'garcia', 'smith', 'kim', 'ito', 'watanabe', 'brown', 'lee'];
  const dom = ['mail-corp.test', 'shop-example.test', 'acme-dev.invalid', 'kaisha.test', 'support.demo-co.test', 'company.invalid'];
  const g = {
    int, pick, str, digits,
    apikey: () => pick([
      () => 'xai-' + key(int(40, 80)),
      () => 'sk-proj-' + key(int(40, 60)),
      () => 'sk-' + key(48),
      () => 'sk-ant-api03-' + key(int(40, 90)),
      () => 'gh' + 'p_' + key(36),
      () => 'github' + '_pat_' + key(22) + '_' + key(59),
      () => 'AK' + 'IA' + str(UP, 16),
      () => 'AI' + 'za' + key(35),
      () => 'xo' + 'xb-' + digits(12) + '-' + digits(12) + '-' + key(24),
      () => 'sk' + '_live_' + key(int(24, 32)),
      () => 'eyJ' + key(int(20, 40)) + '.' + 'eyJ' + key(int(30, 60)) + '.' + key(43),
      () => 'gl' + 'pat-' + key(20)
    ])(),
    privatekey: () => {
      const kind = pick(['RSA ', 'EC ', 'OPENSSH ', '']);
      let body = ''; for (let i = 0; i < int(3, 6); i++) body += str(B64, 64) + '\n';
      return '-----BEGIN ' + kind + 'PRIVATE KEY-----\n' + body + '-----END ' + kind + 'PRIVATE KEY-----';
    },
    password: () => key(int(8, 16)).replace(/^./, pick(['P', 'q', 'Z', 'm'])) + pick(['!', '#', '%', '9', '_x']),
    user: () => pick(last) + (r() < 0.3 ? int(1, 99) : ''),
    email: () => pick(first) + pick(['.', '_', '']) + pick(last) + (r() < 0.3 ? int(1, 99) : '') + '@' + pick(dom),
    phone: () => pick([
      () => '0' + pick(['90', '80', '70']) + '-' + digits(4) + '-' + digits(4),
      () => '03-' + digits(4) + '-' + digits(4),
      () => '06-' + digits(4) + '-' + digits(4),
      () => '0' + int(10, 99) + '-' + digits(3) + '-' + digits(4),
      () => '+81 ' + pick(['90', '80', '3']) + '-' + digits(4) + '-' + digits(4),
      () => '0' + pick(['90', '80']) + digits(8),
      () => '+44 20 ' + digits(4) + ' ' + digits(4),
      () => '+1 (' + int(201, 989) + ') ' + digits(3) + '-' + digits(4),
      () => '(' + int(201, 989) + ') ' + digits(3) + '-' + digits(4)
    ])(),
    phoneFullWidth: () => ('0' + pick(['90', '80']) + '-' + digits(4) + '-' + digits(4)).replace(/[0-9\-]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0xFEE0)),
    ipv4: () => pick([() => '10.' + int(0, 255) + '.' + int(0, 255) + '.' + int(1, 254), () => '192.168.' + int(0, 255) + '.' + int(1, 254), () => int(11, 223) + '.' + int(0, 255) + '.' + int(0, 255) + '.' + int(1, 254)])(),
    ipv6: () => pick([() => '2001:db8:' + str(HEX, 4) + ':' + str(HEX, 4) + '::' + str(HEX, 3), () => Array.from({ length: 8 }, () => str(HEX, 4)).join(':'), () => 'fe80::' + str(HEX, 4) + ':' + str(HEX, 4) + ':' + str(HEX, 4) + ':' + str(HEX, 4)])(),
    mac: () => Array.from({ length: 6 }, () => str('0123456789ABCDEF', 2)).join(pick([':', '-'])),
    postal: () => digits(3) + '-' + digits(4),
    mynumber: (grouped) => { const d = digits(11); const n = d + myNumberCd(d); return grouped ? n.slice(0, 4) + ' ' + n.slice(4, 8) + ' ' + n.slice(8) : n; },
    badMynumber: () => { const d = digits(11); const n = d + ((myNumberCd(d) + int(1, 9)) % 10); return n; },
    account: () => digits(7),
    card: () => { const b = pick(['4', '5' + int(1, 5), '37']) ; const len = b === '37' ? 15 : 16; const n = luhnComplete(b + digits(len - b.length - 1)); return len === 16 ? n.replace(/(\d{4})(?=\d)/g, '$1 ').trim() : n; },
    badCard: () => { const n = luhnComplete('4' + digits(14)); const last = (+n[15] + int(1, 9)) % 10; return (n.slice(0, 15) + last).replace(/(\d{4})(?=\d)/g, '$1-'); },
    entropy: () => key(int(32, 48)),
    // Safe look-alikes (must NOT be hidden)
    sha: () => str(HEX, 40),
    uuid: () => [8, 4, 4, 4, 12].map((n) => str(HEX, n)).join('-'),
    semver: () => int(0, 9) + '.' + int(0, 30) + '.' + int(0, 99),
    date: () => '2026-' + String(int(1, 12)).padStart(2, '0') + '-' + String(int(1, 28)).padStart(2, '0'),
    time: () => String(int(0, 23)).padStart(2, '0') + ':' + String(int(0, 59)).padStart(2, '0') + ':' + String(int(0, 59)).padStart(2, '0'),
    order: () => 'ORD-2026-' + digits(6),
    price: () => '¥' + int(1, 99) + ',' + digits(3),
    port: () => String(pick([3000, 5173, 8080, 8443, 5432])),
    ident: () => pick(['getUserAccountSettings', 'handleSubmitButtonClick', 'parseInvoiceLineItems', 'renderDashboardWidget', 'UserProfileController']) + (r() < 0.5 ? 'V2' : ''),
    sysPath: () => pick(['/usr/local/bin/node', '/var/log/nginx/error.log', '/etc/hosts', 'C:\\Program Files\\nodejs\\node.exe', '/opt/app/server.js', './src/index.ts'])
  };
  return g;
}

// Segment helpers: plain strings are safe text, {t, v} are things that must be hidden.
const S = (t, v) => ({ t, v });
const ENV_REF = '$' + '{TOKEN}';

const DEV = [
  (g) => ['[' + g.date() + ' ' + g.time() + '] ERROR auth failed for ', S('email', g.email()), ' from ', S('ip', g.ipv4()), ' (request ', g.uuid(), ')\n'],
  (g) => ['OPENAI_API_KEY=', S('apikey', g.apikey()), '\nDB_PASSWORD=', S('password', g.password()), '\nPORT=', g.port(), '\nNODE_ENV=production\n'],
  (g) => ['curl -H "Authorization: Bearer ', S('apikey', g.apikey()), '" https://api.service.test/v1/items?limit=20\n'],
  (g) => ['{"user": {"email": "', S('email', g.email()), '", "phone": "', S('phone', g.phone()), '", "id": "', g.uuid(), '"}, "version": "', g.semver(), '"}\n'],
  (g) => ['    at Object.<anonymous> (/home/', S('path', g.user()), '/projects/app/src/', g.ident(), '.js:', g.int(1, 400), ':', g.int(1, 80), ')\n'],
  (g) => ['commit ', g.sha(), '\nAuthor: dev <', S('email', g.email()), '>\nDate:   ', g.date(), '\n'],
  (g) => ['お客様のマイナンバーは ', S('mynumber', g.mynumber(g.int(0, 1) === 1)), ' です。電話 ', S('phone', g.phone()), ' 〒', S('postal', g.postal()), '\n'],
  (g) => ['振込先：○○銀行 普通 ', S('bank', g.account()), '　注文番号 ', g.order(), '　合計 ', g.price(), '\n'],
  (g) => ['card on file: ', S('card', g.card()), ' (expires 08/29), invalid test number ', g.badCard(), '\n'],
  (g) => ['postgres://', S('password', 'app:' + g.password()), '@db.internal.test:5432/main\n'],
  (g) => [S('privatekey', g.privatekey()), '\n'],
  (g) => ['eth0 HWaddr ', S('ip', g.mac()), ' inet6 ', S('ip', g.ipv6()), ' listening on 127.0.0.1:', g.port(), '\n'],
  (g) => ['File "C:\\Users\\', S('path', g.user()), '\\work\\tool\\main.py", line ', g.int(1, 900), ', in ', g.ident(), '\n'],
  (g) => ['session signature ', S('entropy', g.entropy()), ' build ', g.sha().slice(0, 7), ' at ', g.sysPath(), '\n'],
  (g) => ['連絡先 ', S('phone', g.phoneFullWidth()), '（全角）、問い合わせ番号 ', g.order(), '、無効なマイナンバー例 ', g.badMynumber(), '\n']
];

const HELDOUT = [
  (g) => ['2026/12/0' + g.int(1, 9) + ' WARN  login retry user=', S('email', g.email()), ' src=', S('ip', g.ipv4()), ' attempt=', g.int(1, 5), '\n'],
  (g) => ['export ANTHROPIC_API_KEY="', S('apikey', g.apikey()), '"\nexport DEBUG=true\n'],
  (g) => ['diff --git a/config.yml b/config.yml\n-  token: ', S('password', g.password()), '\n+  token: ' + ENV_REF + '\n   timeout: ', g.int(10, 99), '\n'],
  (g) => ['| name | mail | tel |\n|---|---|---|\n| A | ', S('email', g.email()), ' | ', S('phone', g.phone()), ' |\n'],
  (g) => ['Traceback: /Users/', S('path', g.user()), '/Library/app/', g.ident(), '.swift line ', g.int(1, 999), '\n'],
  (g) => ['- name: deploy\n  env:\n    GITHUB_TOKEN: ', S('apikey', g.apikey()), '\n    REGION: ap-northeast-1\n'],
  (g) => ['個人番号：', S('mynumber', g.mynumber(true)), '／郵便番号 ', S('postal', g.postal()), '／携帯 ', S('phone', g.phone()), '\n'],
  (g) => ['返金口座 口座番号 ', S('bank', g.account()), '、請求額 ', g.price(), '、発行日 ', g.date(), '\n'],
  (g) => ['Payment failed for card ', S('card', g.card()), ' at ', g.time(), ' build ', g.semver(), '\n'],
  (g) => ['mongodb+srv://', S('password', 'admin:' + g.password()), '@cluster0.mongo.test/db?retryWrites=true\n'],
  (g) => ['ssh-key:\n', S('privatekey', g.privatekey()), '\nfingerprint ', g.sha().slice(0, 16), '\n'],
  (g) => ['client ', S('ip', g.ipv4()), ' -> server ', S('ip', g.ipv6()), ' mac ', S('ip', g.mac()), ' (localhost:', g.port(), ')\n'],
  (g) => ['ログ保存先: C:\\Users\\', S('path', g.user()), '\\AppData\\Local\\app\\log.txt, 実行: ', g.sysPath(), '\n'],
  (g) => ['"x-signature": "', S('entropy', g.entropy()), '", "trace_id": "', g.uuid(), '", "handler": "', g.ident(), '"\n'],
  (g) => ['Hi team, please email ', S('email', g.email()), ' or call ', S('phone', g.phone()), ' before ', g.date(), '. Ticket ', g.order(), '.\n']
];

function generate(set, count, seed) {
  const r = rng(seed);
  const g = makeGen(r);
  const tpl = set === 'heldout' ? HELDOUT : DEV;
  const docs = [];
  for (let i = 0; i < count; i++) {
    const parts = [];
    const n = 1 + Math.floor(r() * 3);
    for (let k = 0; k < n; k++) parts.push(...tpl[Math.floor(r() * tpl.length)](g));
    let text = '';
    const truth = [];
    for (const p of parts) {
      if (typeof p !== 'object') text += String(p);
      else { truth.push({ start: text.length, end: text.length + p.v.length, type: p.t }); text += p.v; }
    }
    docs.push({ text, truth });
  }
  return docs;
}

module.exports = { generate, rng, makeGen };
