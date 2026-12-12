# offline-proof report: PASS

**PASS**: No attempt to reach anything outside the target was observed in 2 pass(es) (up to 14125 ms each, with the scenario), and the page worked offline. This covers only what was observed.

No attempt to reach anything outside the target was seen during this run, and the page worked offline. This is evidence for the run described below, not a guarantee for every possible use.

| | |
|---|---|
| Target | index.html (file, opened as file) |
| SHA-256 | `ab887c5f174134c7e5953f7a58cf00f2bbc61fc94346d510cd6f99a1e8638216` |
| Browser | Playwright Chromium 160.0.8195.19 |
| Automation | playwright-core 1.66.0, Node v24.22.3, Linux 6.12.115+ x64 |
| Started (UTC) | 2026-12-12T06:36:00.788Z |
| Scenario | paste-safe: sample -> mask & copy -> sample reply -> restore & copy -> advanced -> clear (13 steps) |

## Normal vs offline

| | normal | offline |
|---|---|---|
| Page loaded | yes (19 ms) | yes (15 ms) |
| navigator.onLine | true | false |
| Visible text (characters) | 2311 | 2311 |
| Elements | 120 | 120 |
| Attempts to reach outside | 0 | 0 |
| JavaScript errors | 0 | 0 |
| console.error messages | 0 | 0 |
| Local files that failed | 0 | 0 |
| Scenario steps OK | 13 / 13 | 13 / 13 |
| Downloads | 0 | 0 |
| Observed for (ms) | 14125 | 14045 |

## Findings

- **note** CSP: The page declares a Content Security Policy with connect-src or default-src 'none'. offline-proof checks what the page actually does, not only what the policy says.

## Attempts to reach outside the target (0)

None observed.

## External references declared in the page (0)

None found.

Ordinary links to other sites: 0 (navigation only when clicked; not counted as dependencies).

## JavaScript errors (0)

None.

## Scenario steps

| pass | # | action | selector | status | ms | error |
|---|---|---|---|---|---|---|
| normal | 1 | click (try sample) | #sample | ok | 661 |  |
| normal | 2 | expectText | #output | ok | 607 |  |
| normal | 3 | click (mask and copy) | #copy-masked | ok | 620 |  |
| normal | 4 | click (insert sample AI reply) | #sample-reply | ok | 642 |  |
| normal | 5 | click (restore and copy) | #copy-restored | ok | 624 |  |
| normal | 6 | expectText | #report | ok | 606 |  |
| normal | 7 | click (switch to English) | #lang-en | ok | 612 |  |
| normal | 8 | click (open advanced settings) | #advanced summary | ok | 616 |  |
| normal | 9 | click (screen-share mode) | #shield | ok | 617 |  |
| normal | 10 | click (clear everything) | #clear | ok | 617 |  |
| normal | 11 | fill | #input | ok | 607 |  |
| normal | 12 | click (mask typed text) | #mask | ok | 625 |  |
| normal | 13 | expectText | #output | ok | 605 |  |
| offline | 1 | click (try sample) | #sample | ok | 641 |  |
| offline | 2 | expectText | #output | ok | 605 |  |
| offline | 3 | click (mask and copy) | #copy-masked | ok | 624 |  |
| offline | 4 | click (insert sample AI reply) | #sample-reply | ok | 618 |  |
| offline | 5 | click (restore and copy) | #copy-restored | ok | 615 |  |
| offline | 6 | expectText | #report | ok | 605 |  |
| offline | 7 | click (switch to English) | #lang-en | ok | 611 |  |
| offline | 8 | click (open advanced settings) | #advanced summary | ok | 618 |  |
| offline | 9 | click (screen-share mode) | #shield | ok | 615 |  |
| offline | 10 | click (clear everything) | #clear | ok | 616 |  |
| offline | 11 | fill | #input | ok | 607 |  |
| offline | 12 | click (mask typed text) | #mask | ok | 610 |  |
| offline | 13 | expectText | #output | ok | 603 |  |

## Not verified by this run

- Code paths that did not run: only the scenario steps (13) were exercised. Other buttons, settings, dates, languages or saved data may trigger requests that were not observed.
- Activity after the observation window: offline-proof waited 3000 ms after load, 600 ms after each step and 3000 ms after the last step. Timers that fire later were not seen.
- Only Chromium was tested. Firefox and Safari can behave differently.
- Only page-initiated traffic is observed. Traffic from the browser itself, extensions, the operating system, or a native helper app is out of scope.
- WebRTC and WebTransport are detected from API calls only; their traffic cannot be intercepted. WebSockets opened inside web workers are not intercepted.
- Service workers were blocked; behavior that depends on a service worker cache was not tested.
- Network activity is not the same as personal data leaving. offline-proof does not inspect request contents, and it does not prove that no data leaves through downloads, the clipboard or printing.

## Conditions

- Passes: normal, offline
- Normal pass network: stub: requests outside the target are answered locally with an empty response and never leave this machine; browser DNS is disabled except for localhost
- Offline pass: Playwright offline emulation, plus every request outside the target is aborted and recorded; browser DNS disabled except for localhost
- Service workers: blocked (default)
- Wait after load: 3000 ms; after each step: 600 ms; load timeout: 30000 ms
- Scenario SHA-256: `55dad612bf8c44baa709aa2557640ada4ad41c8512bd836e8a47cd1f3323470c`
- Command: `offline-proof index.html --out reports/offline-proof --report all --scenario scenario.json`

> Only audit apps you own or have permission to test.
> Request bodies, query strings, form values and downloaded file contents are never written to this report.

---

Disclaimer: offline-proof is provided "as is", without warranty of any kind. Nothing is absolute: browsers, web technology and rules change, and the browser behaviors this tool relies on can change too. A PASS covers only what was observed in this run. The author accepts no liability for any damage, data loss, leaked API keys or other secrets, or any resulting claims.

免責：offline-proof は現状のまま（as is）無保証で提供します。ブラウザ・Web技術・ルールは変わるため、絶対はありません。このツールが前提にしているブラウザの動きも変わることがあります。PASS はこの検査で観測できた範囲だけの結果です。本ツールの利用による損害、データの消失、APIキーなど秘密情報の漏えい、それらに起因する請求について、作者は一切責任を負いません。
