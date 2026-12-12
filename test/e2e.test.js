'use strict';
// Real browser tests: headless Chromium opens index.html directly from disk (file://).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright-core');

const FILE = pathToFileURL(path.resolve(__dirname, '..', 'index.html')).href;
let browser;

test.before(async () => { browser = await chromium.launch(); });
test.after(async () => { if (browser) await browser.close(); });

async function open(locale) {
  const context = await browser.newContext({ locale: locale || 'ja-JP' });
  try { await context.grantPermissions(['clipboard-read', 'clipboard-write']); } catch (e) { /* not supported for file:// on some versions */ }
  const page = await context.newPage();
  const problems = [], requests = [];
  page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
  page.on('pageerror', (e) => problems.push(String(e)));
  page.on('request', (r) => { if (!r.url().startsWith('file:')) requests.push(r.url()); });
  await page.goto(FILE);
  return { page, context, problems, requests };
}

const text = (page, sel) => page.textContent(sel);

test('beginner flow: sample -> mask & copy -> sample reply -> restore & copy (Japanese)', async () => {
  const { page, context, problems, requests } = await open('ja-JP');
  assert.equal(await page.getAttribute('html', 'lang'), 'ja');
  await page.click('#sample');
  await page.click('#copy-masked');
  const out = await text(page, '#output');
  for (const l of ['[API_KEY_1]', '[EMAIL_1]', '[PHONE_1]', '[USER_1]', '[IP_1]', '[MYNUMBER_1]']) assert.ok(out.includes(l), l);
  for (const v of ['example-shop.test', '090-1234-5678', '1234 5678 9018', 'yamada\\', '192.168.10.25', 'NotARealKey']) assert.ok(!out.includes(v), v);
  await page.waitForFunction(() => document.getElementById('status').textContent.length > 0);
  const clip = await page.evaluate(() => navigator.clipboard.readText().catch(() => null));
  // Windows turns line breaks into CRLF on the clipboard; that is the OS, not paste-safe.
  if (clip !== null) assert.equal(clip.replace(/\r\n/g, '\n'), out);
  assert.ok(await page.isVisible('#sample-reply'));
  await page.click('#sample-reply');
  await page.click('#copy-restored');
  const restored = await text(page, '#restored');
  assert.ok(restored.includes('yamada.taro@example-shop.test'), 'lower-case email_1 restored');
  assert.ok(restored.includes('090-1234-5678'), '【PHONE_1】 restored');
  assert.ok(restored.includes('[NAME_1]'), 'unknown label left as is');
  const report = await text(page, '#report');
  assert.ok(report.includes('[NAME_1]') && report.includes('email_1') && report.includes('[MYNUMBER_1]'));
  assert.equal(await page.locator('#report .bad').count(), 1);
  assert.deepEqual(problems, []);
  assert.deepEqual(requests, []);
  await context.close();
});

test('language switch: English by browser language, JA/EN toggle, one disclaimer', async () => {
  const { page, context } = await open('en-US');
  assert.equal(await page.getAttribute('html', 'lang'), 'en');
  assert.match(await text(page, '#t-discTitle'), /Disclaimer/);
  assert.match(await text(page, '#copy-masked'), /Mask & copy/);
  await page.click('#lang-ja');
  assert.equal(await page.getAttribute('html', 'lang'), 'ja');
  assert.match(await text(page, '#copy-masked'), /マスクしてコピー/);
  assert.match(await text(page, '#t-discTitle'), /免責/);
  assert.equal(await page.getAttribute('#lang-ja', 'aria-pressed'), 'true');
  assert.equal(await page.locator('#disclaimer').count(), 1);
  await page.click('#lang-en');
  await page.click('#sample');
  assert.match(await page.inputValue('#input'), /alex\.morgan@example-shop\.test/);
  assert.match(await text(page, '#output'), /\[EMAIL_1\]/);
  await context.close();
});

test('manual unmask by clicking a highlight, manual mask by selecting text', async () => {
  const { page, context } = await open('ja-JP');
  await page.click('#sample');
  await page.click('#preview mark.c-email');
  let out = await text(page, '#output');
  assert.ok(out.includes('yamada.taro@example-shop.test') && !out.includes('[EMAIL_1]'), 'email no longer hidden');
  assert.ok(await page.isVisible('#reset-ignore'));
  await page.evaluate(() => {
    const prev = document.getElementById('preview');
    const walker = document.createTreeWalker(prev, NodeFilter.SHOW_TEXT);
    let node; while ((node = walker.nextNode())) { const i = node.data.indexOf('ERROR'); if (i >= 0) { const r = document.createRange(); r.setStart(node, i); r.setEnd(node, i + 5); const s = window.getSelection(); s.removeAllRanges(); s.addRange(r); break; } }
  });
  await page.click('#hide-selection');
  out = await text(page, '#output');
  assert.ok(out.includes('[MANUAL_1]') && !out.includes('ERROR'));
  await page.click('#reset-ignore');
  out = await text(page, '#output');
  assert.ok(out.includes('[EMAIL_1]'));
  await context.close();
});

test('advanced settings: category toggle, always-hide list and screen-share mode', async () => {
  const { page, context } = await open('ja-JP');
  await page.click('#sample');
  await page.click('#advanced summary');
  await page.uncheck('#cat-email');
  assert.ok((await text(page, '#output')).includes('yamada.taro@example-shop.test'));
  await page.check('#cat-email');
  await page.fill('#always-hide', 'shop');
  await page.dispatchEvent('#always-hide', 'change');
  assert.ok((await text(page, '#output')).includes('[CUSTOM_1]'));
  await page.check('#shield');
  const prev = await text(page, '#preview');
  assert.ok(!prev.includes('090-1234-5678'), 'real values hidden on screen');
  await context.close();
});

test('clear button empties everything; nothing is stored in the browser; reload forgets the table', async () => {
  const { page, context } = await open('ja-JP');
  await page.click('#sample');
  await page.click('#copy-masked');
  await page.click('#sample-reply');
  const storage = await page.evaluate(async () => ({
    local: localStorage.length, session: sessionStorage.length, cookie: document.cookie,
    idb: indexedDB.databases ? (await indexedDB.databases()).length : 0
  }));
  assert.deepEqual(storage, { local: 0, session: 0, cookie: '', idb: 0 });
  assert.match(await text(page, '#mem'), /[1-9]/);
  await page.click('#clear');
  assert.equal(await page.inputValue('#input'), '');
  assert.equal(await page.inputValue('#reply'), '');
  assert.equal(await text(page, '#preview'), '');
  assert.equal(await text(page, '#output'), '');
  assert.equal(await text(page, '#restored'), '');
  assert.match(await text(page, '#mem'), /0/);
  await page.click('#sample');
  await page.reload();
  await page.fill('#reply', 'see [EMAIL_1]');
  await page.click('#copy-restored');
  assert.equal(await text(page, '#restored'), 'see [EMAIL_1]');
  await context.close();
});
