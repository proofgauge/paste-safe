'use strict';
// Randomized round-trip tests: restore(mask(x)) must give back x exactly, also when the AI
// changed how the labels look. Fixed seeds, so every run checks the same cases.
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../src/engine.js');
const { generate, rng } = require('./corpus.js');

const NOISE = ['', ' ', '\n', '\r\n', '\t', '「', '」', '(', ')', '[', ']', '"', "'", ':', '😀', 'é', 'é', '日本語', '\x60\x60\x60\n', '| ', '**', 'さん', '_', '-'];

function docs(seed, n) {
  const r = rng(seed);
  const base = generate(seed % 2 ? 'dev' : 'heldout', n, seed).map((d) => d.text);
  return base.map((t) => {
    let out = '';
    for (const part of t.split(/(\s+)/)) out += part + (r() < 0.15 ? NOISE[Math.floor(r() * NOISE.length)] : '');
    if (r() < 0.1) out = 'note [EMAIL_1] already here\n' + out;
    return out;
  });
}

const MUTATIONS = {
  lower: (k) => '[' + k.toLowerCase() + ']',
  lenticular: (k) => '【' + k + '】',
  spaces: (k) => '[ ' + k + ' ]',
  fullwidth: (k) => '［' + k.replace(/[A-Z0-9_]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0xFEE0)) + '］',
  escaped: (k) => '\\[' + k.replace(/_/g, '\\_') + '\\]',
  hyphen: (k) => '[' + k.replace(/_/g, '-') + ']',
  bare: (k) => k
};

function mutate(masked, spans, fn, name) {
  let out = '', pos = 0;
  for (const sp of spans) {
    const before = masked[sp.start - 1] || ' ', after = masked[sp.end] || ' ';
    const unsafeBare = name === 'bare' && /[A-Za-z0-9_\[\]【】<>{}()（）「」『』\\]/.test(before + after);
    out += masked.slice(pos, sp.start) + (unsafeBare ? masked.slice(sp.start, sp.end) : fn(sp.key));
    pos = sp.end;
  }
  return out + masked.slice(pos);
}

test('round trip is exact for every label style (900 random documents)', () => {
  let n = 0;
  for (const seed of [11, 12, 13]) {
    for (const x of docs(seed, 100)) {
      for (const style of ['square', 'angle', 'curly']) {
        const s = E.createSession();
        const m = E.mask(x, { style }, s);
        const r = E.restore(m.masked, s);
        assert.equal(r.text, x, 'style ' + style + ' seed ' + seed);
        assert.deepEqual(r.missing, []);
        n++;
      }
    }
  }
  assert.equal(n, 900);
});

test('round trip survives AI-changed labels (7 kinds of changes x 200 documents)', () => {
  for (const [name, fn] of Object.entries(MUTATIONS)) {
    for (const x of docs(21, 200)) {
      const s = E.createSession();
      const m = E.mask(x, {}, s);
      const changed = mutate(m.masked, m.maskedSpans, fn, name);
      const r = E.restore(changed, s);
      assert.equal(r.text, x, 'mutation ' + name);
    }
  }
});

test('labels are told apart: [EMAIL_1] vs [EMAIL_10] vs [EMAIL_11]', () => {
  const s = E.createSession();
  const emails = Array.from({ length: 12 }, (_, i) => 'user' + i + '@mail.test');
  const x = emails.join(', ');
  const m = E.mask(x, {}, s);
  assert.ok(m.masked.includes('[EMAIL_10]') && m.masked.includes('[EMAIL_1],'));
  assert.equal(E.restore(m.masked, s).text, x);
  assert.equal(E.restore('[EMAIL_11] [EMAIL_1] [EMAIL_10]', s).text, 'user10@mail.test user0@mail.test user9@mail.test');
});

test('a value that contains label-like text is not replaced twice', () => {
  const s = E.createSession();
  const x = 'name [EMAIL_2] and mail a@b.test and b@c.test';
  const m = E.mask(x, { alwaysHide: ['name [EMAIL_2]'] }, s);
  const r = E.restore(m.masked, s);
  assert.equal(r.text, x);
});

test('masked JSON stays valid JSON and restores exactly', () => {
  const obj = { user: { email: 'taro@mail.test', phone: '090-1234-5678', ip: '10.1.2.3' }, password: 'S3cretPassw0rd!', list: ['a@b.test', 'a@b.test'] };
  const x = JSON.stringify(obj, null, 2);
  const s = E.createSession();
  const m = E.mask(x, {}, s);
  const parsed = JSON.parse(m.masked);
  assert.equal(parsed.user.email, '[EMAIL_1]');
  assert.equal(parsed.list[1], '[EMAIL_2]');
  assert.equal(E.restore(m.masked, s).text, x);
});

test('markdown code blocks and tables restore exactly', () => {
  const fence = '\x60\x60\x60';
  const x = '## Log\n' + fence + 'bash\ncurl -u admin:Pa55w0rdX@ https://h.test -H "X-Mail: dev@corp.test"\n' + fence + '\n| ip | mail |\n|---|---|\n| 10.0.0.9 | ops@corp.test |\n';
  const s = E.createSession();
  const m = E.mask(x, {}, s);
  assert.ok(!m.masked.includes('dev@corp.test') && !m.masked.includes('10.0.0.9'));
  const aiReply = 'Here is the fixed table:\n| ip | mail |\n|---|---|\n| ' + '\x60[IP_1]\x60' + ' | [EMAIL_2] |\n';
  assert.equal(E.restore(aiReply, s).text, 'Here is the fixed table:\n| ip | mail |\n|---|---|\n| \x6010.0.0.9\x60 | ops@corp.test |\n');
  assert.equal(E.restore(m.masked, s).text, x);
});

test('overlapping matches: a URL with a password and an email-like part becomes one label', () => {
  const s = E.createSession();
  const x = 'postgres://app:pw1234567@db.test:5432/x and app@db.test';
  const m = E.mask(x, {}, s);
  assert.equal(m.masked, 'postgres://[CREDENTIAL_1]@db.test:5432/x and [EMAIL_1]');
  assert.equal(E.restore(m.masked, s).text, x);
});
