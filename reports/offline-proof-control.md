# offline-proof audit and control experiment

Run with offline-proof 0.1.0 (a separate proofgauge tool) on 2026-12-12 (UTC). Re-run: `OFFLINE_PROOF_CLI=.../offline-proof/dist/cli.js node scripts/offline-audit.js`.

## 1. The shipped index.html

- Verdict: **PASS** (normal pass and offline pass, with the 13-step click-through in [scenario.json](../scenario.json): sample, mask & copy, sample reply, restore & copy, English, advanced settings, screen-share mode, clear, type and mask).
- Full report: [offline-proof/report.md](offline-proof/report.md) · [HTML](offline-proof/report.html) · [JSON](offline-proof/report.json)

## 2. Control experiment: can the audit see a problem at all?

Each row is a copy of index.html with one fault planted on purpose. The planted addresses use the reserved `.invalid` domain.

| Planted fault | Expected | Result | As expected |
|---|---|---|---|
| external stylesheet added (CSP kept) | FAIL | FAIL | yes |
| delayed fetch added (CSP kept) | blocked by the page's own CSP | PASS (planted script refused by CSP, never ran) | yes |
| CSP removed + delayed fetch | FAIL | FAIL | yes |
| CSP removed + beacon | FAIL | FAIL | yes |
| CSP removed + upload on button click (scenario) | FAIL | FAIL | yes |

When the Content Security Policy (the page's built-in rule list that tells the browser what it may load) is kept, a planted inline script is refused by the browser and never runs. That is why that row passes: nothing tried to leave. With the policy removed, every planted request was caught.
