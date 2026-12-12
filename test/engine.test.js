'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../src/engine.js');

// Fake values are assembled at run time so this file holds no key-shaped literal.
const FAKE = {
  xai: 'xai-' + 'Ab12Cd34Ef56Gh78Ij90Kl12Mn34',
  openai: 'sk-' + 'proj-' + 'Zy98Xw76Vu54Ts32Rq10PoNmLk',
  anthropic: 'sk-' + 'ant-' + 'api03-Qa1Ws2Ed3Rf4Tg5Yh6Uj7Ik8',
  github: 'gh' + 'p_' + 'A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q7r8',
  aws: 'AK' + 'IA' + 'ABCDEFGHIJ234567',
  jwt: 'eyJ' + 'hbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.dozjgNryP4J3jVmNHl0w5N_XgL0n3I9PlFUP0THsR8U'
};
const BT = '\x60';

function hides(text, value, opts) {
  const r = E.mask(text, opts, E.createSession());
  return !r.masked.includes(value);
}

test('My Number check digit follows the official example (12345678901 -> 8)', () => {
  assert.equal(E.myNumberCheckDigit('12345678901'), 8);
  assert.equal(E.myNumberCheckDigit('12345678905'), 0); // remainder 0
  assert.equal(E.myNumberCheckDigit('12345678900'), 0); // remainder 1
  assert.equal(E.myNumberValid('1234 5678 9018'), true);
  assert.equal(E.myNumberValid('123456789019'), false);
});

test('Luhn check accepts valid and rejects invalid card numbers', () => {
  assert.equal(E.luhnValid('4111 1111 1111 1111'), true);
  assert.equal(E.luhnValid('4111 1111 1111 1112'), false);
  assert.equal(E.luhnValid('4901234567894'), false); // 13 digits (JAN length) is not treated as a card
});

test('known API key and token shapes are hidden', () => {
  for (const [name, v] of Object.entries(FAKE)) {
    assert.ok(hides('value: ' + v + ' end', v), name);
  }
  assert.ok(hides('Authorization: Bearer ' + 'abcDEF1234567890ghiJKL', 'abcDEF1234567890ghiJKL'));
});

test('private key blocks become one label', () => {
  const block = '-----BEGIN ' + 'RSA PRIVATE KEY-----\nMIIEow' + 'IBAAKCAQEA0abc\n-----END RSA PRIVATE KEY-----';
  const r = E.mask('key:\n' + block + '\nok', {}, E.createSession());
  assert.equal(r.masked, 'key:\n[PRIVATE_KEY_1]\nok');
});

test('passwords in key=value, JSON and URLs are hidden, placeholders are not', () => {
  assert.ok(hides('DB_PASSWORD=Hunter2Secret!', 'Hunter2Secret!'));
  assert.ok(hides('{"password": "s3cretPass"}', 's3cretPass'));
  assert.ok(hides('postgres://app:Pa55word@db.local/main', 'app:Pa55word'));
  assert.ok(hides('パスワード：Abcd1234', 'Abcd1234'));
  for (const t of ['password: <your password>', 'API_KEY=YOUR_API_KEY', 'secret: changeme', 'password=********', 'token: ' + '$' + '{TOKEN}']) {
    assert.equal(E.detect(t).length, 0, t);
  }
});

test('emails, phones, IPs, MACs, user names in paths', () => {
  const r = E.mask('a@b-corp.test 090-1234-5678 03-1234-5678 +81 90-1234-5678 +1 (555) 010-4477 10.0.0.12 fe80::1a2b:3c4d:5e6f:7a8b AA:BB:CC:DD:EE:FF C:\\Users\\yamada\\x /home/alex/y /Users/kim/z', {}, E.createSession());
  assert.equal(r.masked, '[EMAIL_1] [PHONE_1] [PHONE_2] [PHONE_3] [PHONE_4] [IP_1] [IP_2] [MAC_1] C:\\Users\\[USER_1]\\x /home/[USER_2]/y /Users/[USER_3]/z');
});

test('safe look-alikes are left alone', () => {
  for (const t of ['127.0.0.1:3000', '0.0.0.0', 'support@example.com', 'v1.2.3', '2026-12-12 10:15:42', 'commit 3f9a2c7e8b1d4f6a0c5e9b2d7f1a3c8e6b4d2f0a', '550e8400-e29b-41d4-a716-446655440000', 'C:\\Users\\Public\\x', '/usr/local/bin']) {
    assert.deepEqual(E.detect(t).map((s) => s.value), [], t);
  }
});

test('Japanese postal codes, My Number, bank-like numbers need context', () => {
  const r = E.mask('〒100-0001 郵便番号 150-0002 マイナンバー 123456789018 普通 1234567', {}, E.createSession());
  assert.equal(r.masked, '〒[POSTAL_1] 郵便番号 [POSTAL_2] マイナンバー [MYNUMBER_1] 普通 [ACCOUNT_1]');
  assert.equal(E.detect('order 1234567 total 100-0001').length, 0);
  assert.equal(E.detect('マイナンバー 123456789019').length, 0, 'bad check digit');
  const bare = E.detect('id 123456789018');
  assert.equal(bare.length, 1); assert.equal(bare[0].maybe, true, 'bare 12 digits with a valid check digit is only "maybe"');
});

test('full-width digits and symbols are detected and restored exactly', () => {
  const t = '電話 ０９０－１２３４－５６７８ メール ｔａｒｏ＠ｍａｉｌ．ｔｅｓｔ';
  const s = E.createSession();
  const r = E.mask(t, {}, s);
  assert.equal(r.masked, '電話 [PHONE_1] メール [EMAIL_1]');
  assert.equal(E.restore(r.masked, s).text, t);
});

test('same value -> same label, also across several masks in one session', () => {
  const s = E.createSession();
  const a = E.mask('x@y.test and x@y.test', {}, s);
  assert.equal(a.masked, '[EMAIL_1] and [EMAIL_1]');
  const b = E.mask('z@y.test then x@y.test', {}, s);
  assert.equal(b.masked, '[EMAIL_2] then [EMAIL_1]');
});

test('categories can be switched off; always-hide, never-hide, manual and ignore lists work', () => {
  assert.equal(E.mask('a@b.test', { categories: { email: false } }, E.createSession()).masked, 'a@b.test');
  assert.equal(E.mask('Project Falcon by ACME', { alwaysHide: ['Project Falcon', 'ACME'] }, E.createSession()).masked, '[CUSTOM_1] by [CUSTOM_2]');
  assert.equal(E.mask('me@mine.test you@yours.test', { neverHide: ['me@mine.test'] }, E.createSession()).masked, 'me@mine.test [EMAIL_1]');
  assert.equal(E.mask('Tanaka called', { manual: ['Tanaka'] }, E.createSession()).masked, '[MANUAL_1] called');
  assert.equal(E.mask('a@b.test', { ignore: ['a@b.test'] }, E.createSession()).masked, 'a@b.test');
});

test('label styles', () => {
  assert.equal(E.mask('a@b.test', { style: 'angle' }, E.createSession()).masked, '<EMAIL_1>');
  assert.equal(E.mask('a@b.test', { style: 'curly' }, E.createSession()).masked, '{{EMAIL_1}}');
});

test('labels already in the input are never reused', () => {
  const s = E.createSession();
  const r = E.mask('old note [EMAIL_1] new a@b.test', {}, s);
  assert.equal(r.masked, 'old note [EMAIL_1] new [EMAIL_2]');
  const back = E.restore(r.masked, s);
  assert.equal(back.text, 'old note [EMAIL_1] new a@b.test');
  assert.deepEqual(back.unknown.map((u) => u.found), ['[EMAIL_1]']);
});

test('restore handles AI-changed labels and never guesses', () => {
  const s = E.createSession();
  E.mask('a@b.test 090-1234-5678 10.0.0.1 C:\\Users\\kim\\x', {}, s);
  const reply = 'Mail email_1, call 【PHONE_1】, host ［ＩＰ＿１］, user [ USER_1 ], also \\[EMAIL\\_1\\], [Email-1], ' + BT + '[EMAIL_1]' + BT + ', ask [NAME_1] and [EMAIL_2] and [EMAIL_10].';
  const r = E.restore(reply, s);
  assert.equal(r.text, 'Mail a@b.test, call 090-1234-5678, host 10.0.0.1, user kim, also a@b.test, a@b.test, ' + BT + 'a@b.test' + BT + ', ask [NAME_1] and [EMAIL_2] and [EMAIL_10].');
  assert.deepEqual(r.unknown.map((u) => u.found).sort(), ['[EMAIL_10]', '[EMAIL_2]', '[NAME_1]']);
  assert.ok(r.fixed.length >= 5);
  assert.deepEqual(r.missing, []);
});

test('restore reports labels the AI dropped', () => {
  const s = E.createSession();
  E.mask('a@b.test 090-1234-5678', {}, s);
  const r = E.restore('only [EMAIL_1] here', s);
  assert.deepEqual(r.missing, ['PHONE_1']);
});

test('plain words are not mistaken for labels', () => {
  const s = E.createSession();
  E.mask('a@b.test', {}, s);
  const t = 'Step email 1 of the guide. ip 1 is fine.';
  assert.equal(E.restore(t, s).text, t);
});

test('clearSession empties the table', () => {
  const s = E.createSession();
  E.mask('a@b.test', {}, s);
  assert.equal(E.sessionSize(s), 1);
  E.clearSession(s);
  assert.equal(E.sessionSize(s), 0);
  assert.equal(E.restore('[EMAIL_1]', s).text, '[EMAIL_1]');
});
