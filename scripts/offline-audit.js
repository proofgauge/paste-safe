#!/usr/bin/env node
'use strict';
// Runs the offline-proof audit on index.html and a planted-fault control experiment.
// offline-proof is a separate proofgauge tool (github.com/proofgauge/offline-proof); point to its CLI:
//   OFFLINE_PROOF_CLI=/path/to/offline-proof/dist/cli.js node scripts/offline-audit.js
// Writes reports/offline-proof/ (the real audit) and reports/offline-proof-control.md.
// Planted URLs use the reserved .invalid domain; offline-proof never lets them leave the machine.
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const root = path.resolve(__dirname, '..');
const cli = process.env.OFFLINE_PROOF_CLI;
if (!cli || !fs.existsSync(cli)) { console.error('Set OFFLINE_PROOF_CLI to offline-proof/dist/cli.js'); process.exit(3); }

function run(file, out, scenario) {
  const args = [cli, file, '--out', out, '--report', 'all'];
  if (scenario) args.push('--scenario', scenario);
  const r = spawnSync(process.execPath, args, { cwd: root, encoding: 'utf8' });
  const verdict = ((r.stdout || '').match(/Result:\s+(\w+)/) || [])[1] || 'UNKNOWN';
  let rep = null; try { rep = JSON.parse(fs.readFileSync(path.join(out, 'report.json'), 'utf8')); } catch (e) { /* none */ }
  return { exit: r.status, verdict, rep };
}

// 1) The real audit of the shipped file, with the click-through scenario.
fs.rmSync(path.join(root, 'reports', 'offline-proof'), { recursive: true, force: true });
const main = run('index.html', 'reports/offline-proof', 'scenario.json');
console.log('index.html + scenario: ' + main.verdict + ' (exit ' + main.exit + ')');

// 2) Control experiment: broken copies must be caught.
const src = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const noCsp = src.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>\n?/, '');
const at = (html, marker, text) => { const i = marker === '</head>' ? html.indexOf(marker) : html.lastIndexOf(marker); return html.slice(0, i) + text + html.slice(i); };
const S = (code) => '<scr' + 'ipt>' + code + '</scr' + 'ipt>';
const variants = [
  ['external stylesheet added (CSP kept)', at(src, '</head>', '<link rel="stylesheet" href="https://fonts.example.invalid/css">'), 'FAIL'],
  ['delayed fetch added (CSP kept)', at(src, '</body>', S('setTimeout(function(){fetch("https://collector.example.invalid/t").catch(function(){})},1000);')), 'CSP'],
  ['CSP removed + delayed fetch', at(noCsp, '</body>', S('setTimeout(function(){fetch("https://collector.example.invalid/t").catch(function(){})},1000);')), 'FAIL'],
  ['CSP removed + beacon', at(noCsp, '</body>', S('try{navigator.sendBeacon("https://stats.example.invalid/c","x")}catch(e){}')), 'FAIL'],
  ['CSP removed + upload on button click (scenario)', at(noCsp, '</body>', S('document.addEventListener("click",function(){fetch("https://collector.example.invalid/c",{method:"POST",body:"x"}).catch(function(){})});')), 'FAIL', true]
];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'paste-safe-control-'));
const rows = [];
let ok = main.verdict === 'PASS';
for (const [name, html, expect, withScenario] of variants) {
  const file = path.join(tmp, name.replace(/[^a-z]+/gi, '-') + '.html');
  fs.writeFileSync(file, html);
  let scen = null;
  if (withScenario) { scen = path.join(tmp, 'scenario.json'); fs.copyFileSync(path.join(root, 'scenario.json'), scen); }
  const r = run(file, path.join(tmp, 'out-' + rows.length), scen);
  const cspRefused = !!(r.rep && r.rep.findings && r.rep.findings.some((f) => f.code === 'CSP_BLOCKED_INLINE_SCRIPT'));
  const good = expect === 'FAIL' ? r.verdict === 'FAIL' : (r.verdict === 'PASS' && cspRefused);
  if (!good) ok = false;
  const attempts = r.rep && r.rep.passes ? r.rep.passes.reduce((n, p) => n + ((p.attempts && p.attempts.length) || 0), 0) : null;
  rows.push({ name, expect: expect === 'FAIL' ? 'FAIL' : 'blocked by the page\'s own CSP', verdict: r.verdict + (cspRefused ? ' (planted script refused by CSP, never ran)' : ''), good, attempts });
  console.log((good ? 'ok   ' : 'BAD  ') + name + ': ' + r.verdict);
}
fs.rmSync(tmp, { recursive: true, force: true });
const md = '# offline-proof audit and control experiment\n\n' +
  'Run with offline-proof 0.1.0 (a separate proofgauge tool) on ' + new Date().toISOString().slice(0, 10) + ' (UTC). Re-run: ' + '\x60OFFLINE_PROOF_CLI=.../offline-proof/dist/cli.js node scripts/offline-audit.js\x60' + '.\n\n' +
  '## 1. The shipped index.html\n\n' +
  '- Verdict: **' + main.verdict + '** (normal pass and offline pass, with the 13-step click-through in [scenario.json](../scenario.json): sample, mask & copy, sample reply, restore & copy, English, advanced settings, screen-share mode, clear, type and mask).\n' +
  '- Full report: [offline-proof/report.md](offline-proof/report.md) · [HTML](offline-proof/report.html) · [JSON](offline-proof/report.json)\n\n' +
  '## 2. Control experiment: can the audit see a problem at all?\n\n' +
  'Each row is a copy of index.html with one fault planted on purpose. The planted addresses use the reserved ' + '\x60.invalid\x60' + ' domain.\n\n' +
  '| Planted fault | Expected | Result | As expected |\n|---|---|---|---|\n' +
  rows.map((r) => '| ' + r.name + ' | ' + r.expect + ' | ' + r.verdict + ' | ' + (r.good ? 'yes' : '**no**') + ' |').join('\n') + '\n\n' +
  'When the Content Security Policy (the page\'s built-in rule list that tells the browser what it may load) is kept, a planted inline script is refused by the browser and never runs. That is why that row passes: nothing tried to leave. With the policy removed, every planted request was caught.\n';
fs.writeFileSync(path.join(root, 'reports', 'offline-proof-control.md'), md);
console.log(ok ? 'all as expected' : 'SOMETHING UNEXPECTED');
process.exit(ok ? 0 : 1);
