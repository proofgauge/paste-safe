#!/usr/bin/env node
'use strict';
// Makes the README screenshots from the built-in sample (all values are made up).
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright-core');
const FILE = pathToFileURL(path.resolve(__dirname, '..', 'index.html')).href;
(async () => {
  const browser = await chromium.launch();
  for (const [locale, name] of [['ja-JP', 'screenshot-ja.png'], ['en-US', 'screenshot-en.png']]) {
    const page = await (await browser.newContext({ locale, viewport: { width: 1000, height: 900 }, deviceScaleFactor: 1 })).newPage();
    await page.goto(FILE);
    await page.click('#sample');
    await page.click('#sample-reply');
    await page.evaluate(() => { document.getElementById('status').textContent = ''; });
    await page.screenshot({ path: path.resolve(__dirname, '..', 'docs', name), fullPage: true });
  }
  await browser.close();
})();
