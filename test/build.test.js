'use strict';
// The shipped index.html must be exactly what scripts/build.js makes from src/, and must not be able to
// reach the network or store anything.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { build } = require('../scripts/build.js');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8').replace(/\r\n/g, '\n');

test('index.html is in sync with src/ (run npm run build after editing src/)', () => {
  assert.equal(html, build());
});

test('index.html contains the same engine the unit tests run', () => {
  const engine = fs.readFileSync(path.join(root, 'src', 'engine.js'), 'utf8').replace(/\r\n/g, '\n');
  assert.ok(html.includes(engine));
});

test('strict Content Security Policy blocks all network access and unknown scripts', () => {
  const m = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/);
  assert.ok(m, 'CSP meta tag present');
  const csp = m[1];
  for (const d of ["default-src 'none'", "connect-src 'none'", "img-src 'none'", "font-src 'none'", "form-action 'none'", "base-uri 'none'"]) assert.ok(csp.includes(d), d);
  assert.ok(!csp.includes('unsafe-inline') && !csp.includes('unsafe-eval'), 'no unsafe-inline / unsafe-eval');
  assert.match(csp, /script-src 'sha256-[A-Za-z0-9+\/=]+'/);
});

test('no external resources, no network APIs, no browser storage in the shipped file', () => {
  assert.equal((html.match(/<script/g) || []).length, 1, 'one inline script');
  assert.doesNotMatch(html, /https?:\/\//, 'no http(s) URLs at all');
  assert.doesNotMatch(html, /<(?:link|img|iframe|object|embed|audio|video|source)\b/i);
  assert.doesNotMatch(html, /\b(?:src|href|action)\s*=/i);
  assert.doesNotMatch(html, /@import|url\(/i);
  for (const api of ['fetch(', 'XMLHttpRequest', 'sendBeacon', 'WebSocket', 'EventSource', 'localStorage', 'sessionStorage', 'indexedDB', 'document.cookie', 'serviceWorker', 'eval(', 'new Function']) {
    assert.ok(!html.includes(api), api);
  }
});

test('exactly one disclaimer section in the tool and in each README', () => {
  assert.equal((html.match(/id="disclaimer"/g) || []).length, 1);
  const ui = fs.readFileSync(path.join(root, 'src', 'i18n.js'), 'utf8');
  assert.equal((ui.match(/一切責任を負いません/g) || []).length, 1);
  assert.equal((ui.match(/accepts no liability/g) || []).length, 1);
  const en = fs.readFileSync(path.join(root, 'README.md'), 'utf8');
  const ja = fs.readFileSync(path.join(root, 'README.ja.md'), 'utf8');
  assert.equal((en.match(/^## Disclaimer/gm) || []).length, 1);
  assert.equal((en.match(/no liability/g) || []).length, 1);
  assert.equal((ja.match(/^## 免責/gm) || []).length, 1);
  assert.equal((ja.match(/一切責任を負いません/g) || []).length, 1);
});
