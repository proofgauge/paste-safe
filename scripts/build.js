#!/usr/bin/env node
'use strict';
// Builds the single shippable file index.html from src/.
// The engine, UI text, UI code and CSS are inlined; the Content Security Policy allows only
// these exact inline blocks (by SHA-256 hash) and blocks every network request.
// Usage: node scripts/build.js          (writes index.html)
//        node scripts/build.js --check  (fails if index.html is out of date)
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const root = path.resolve(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8').replace(/\r\n/g, '\n');

function build() {
  const engine = read('src/engine.js');
  const script = '\n' + engine + '\n' + read('src/i18n.js') + '\n' + read('src/ui.js') + '\n';
  const style = read('src/style.css');
  if (script.includes('<\/script') || style.includes('</style')) throw new Error('closing tag inside inline block');
  const h = (s) => "'sha256-" + crypto.createHash('sha256').update(s, 'utf8').digest('base64') + "'";
  const csp = [
    "default-src 'none'",
    'script-src ' + h(script),
    'style-src ' + h(style),
    "img-src 'none'", "font-src 'none'", "connect-src 'none'", "media-src 'none'", "object-src 'none'",
    "frame-src 'none'", "worker-src 'none'", "manifest-src 'none'",
    "form-action 'none'", "base-uri 'none'"
  ].join('; ');
  const tpl = read('src/template.html');
  const parts = tpl.split(/__CSP__|__STYLE__|__SCRIPT__/);
  if (parts.length !== 4) throw new Error('template placeholders missing');
  return parts[0] + csp + parts[1] + style + parts[2] + script + parts[3];
}

module.exports = { build };

if (require.main === module) {
  const html = build();
  const out = path.join(root, 'index.html');
  if (process.argv.includes('--check')) {
    const cur = fs.existsSync(out) ? fs.readFileSync(out, 'utf8').replace(/\r\n/g, '\n') : '';
    if (cur !== html) { console.error('index.html is out of date. Run: npm run build'); process.exit(1); }
    console.log('index.html is up to date.');
  } else {
    fs.writeFileSync(out, html);
    console.log('wrote index.html (' + Buffer.byteLength(html) + ' bytes)');
  }
}
