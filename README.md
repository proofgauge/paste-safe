# paste-safe

**Hide API keys and personal info before you paste text into an AI chat, then put the real values back into the AI's reply.**

paste-safe is one HTML file that you open in your browser. You paste a log, an error message, a config file or a draft email. It swaps risky parts for **labels** such as `[API_KEY_1]` or `[EMAIL_1]` (a label is a short placeholder that stands for the real value). You paste that into Grok, ChatGPT, Claude or any other AI. When the AI answers, you paste the answer back and paste-safe puts the real values back in.

It is for anyone who asks AI for help with real work: developers pasting logs, support staff pasting customer messages, people in Japan whose text contains phone numbers, postal codes or a My Number. Free, MIT licensed, no install, no account, no API key, no network.

![paste-safe with the built-in sample: hidden values highlighted, the AI's reply restored, and a warning list](docs/screenshot-en.png)

*The built-in sample (all values are made up). [日本語の説明はこちら（README.ja.md）](README.ja.md)*

## How this was built (Grok Bot scope)

paste-safe was built with **Grok Bot**, xAI's AI assistant, working in its own Linux workspace.

- **Done by Grok Bot:** the research and design, all code in `src/` and `scripts/`, the 38 automated tests, the synthetic test data and the [accuracy report](reports/accuracy.md), the [offline-proof audit](reports/offline-proof-control.md), these READMEs and the GitHub Actions checks on Ubuntu, Windows and macOS.
- **Done by the project owner, outside Grok Bot:** choosing this idea from Grok Bot's shortlist, approving the design, asking for improvements, and approving publication.
- **Who has used it so far:** only our own tests on made-up data. These are not reports from outside users, and there is no outside adoption to report.

Project home: [proofgauge.github.io](https://proofgauge.github.io/) · GitHub: [github.com/proofgauge](https://github.com/proofgauge) · X: [@proofgauge](https://x.com/proofgauge)

## Start in 3 steps

1. **Download:** on this page, press the green **Code** button, then **Download ZIP** ([direct link](https://github.com/proofgauge/paste-safe/archive/refs/heads/main.zip)).
2. **Unzip:** double-click the ZIP file (on Windows: right-click, then **Extract All**).
3. **Open:** double-click `index.html`. It opens in your browser (Chrome, Edge, Firefox or Safari). No installation and no internet connection are needed.

New here? Press **Try sample** first. It fills in made-up data, so you can try the whole round trip in about 10 seconds.

## How to use it (4 steps on one screen)

1. **Paste your text** into box 1.
2. **Check** box 2. Every part that will be hidden is colored. Click a colored part if it should *not* be hidden. If something was missed (for example a person's name), select it with the mouse and press **Hide selection**. Then press **Mask & copy**.
3. Paste into your AI chat. When it answers, **paste the reply** into box 3.
4. Press **Restore & copy**. The labels turn back into the real values, and a list tells you:
   - labels the AI **changed** (for example `email_1`, `【PHONE_1】` or `[ USER_1 ]`), which were fixed and restored;
   - labels that **could not be restored** because they are not in this tab's table (for example `[NAME_1]` made up by the AI). paste-safe never guesses;
   - labels that **did not appear** in the reply.

The language switch (日本語 / English) is at the top right. **Advanced** lets you choose what to detect, add words to always hide or never hide, change the label style (`[EMAIL_1]`, `<EMAIL_1>`, `{{EMAIL_1}}`), and turn on **screen-share mode**, which shows ●●● instead of real values on screen.

Example:

```text
You paste:      api_key=xai-...  owner: alex.morgan@example-shop.test  log: /home/alex/app.log
The AI sees:    api_key=[API_KEY_1]  owner: [EMAIL_1]  log: /home/[USER_1]/app.log
The AI replies: Ask email_1 to rotate [API_KEY_1].
You get back:   Ask alex.morgan@example-shop.test to rotate xai-...
```

## What it looks for

| Kind | Label | How |
|---|---|---|
| API keys and tokens: xAI (`xai-`), OpenAI (`sk-`), Anthropic (`sk-ant-`), GitHub (`ghp_`, `github_pat_`), GitLab, Slack, Stripe, Google (`AIza`), AWS (`AKIA`), JWT, `Bearer` tokens | `API_KEY`, `TOKEN`, `AWS_KEY`, `JWT` | known prefixes and shapes (key formats are public conventions and can change) |
| Private keys (`-----BEGIN ... PRIVATE KEY-----`) | `PRIVATE_KEY` | the whole block |
| Passwords | `PASSWORD`, `CREDENTIAL` | `password=...`, `"token": "..."`, `パスワード：...`, and `user:pass@` in URLs. Placeholders such as `YOUR_API_KEY` are skipped |
| Email addresses | `EMAIL` | `@example.com` addresses are skipped |
| Phone numbers | `PHONE` | Japanese (`090-1234-5678`, `03-1234-5678`, `+81`), US and international |
| IP and MAC addresses | `IP`, `MAC` | IPv4, IPv6, MAC. `127.x` and `0.0.0.0` are skipped |
| User names in file paths | `USER` | `C:\Users\name`, `/home/name`, `/Users/name` (only the name is replaced) |
| Japanese postal codes | `POSTAL` | only next to `〒`, `郵便番号` or a prefecture name |
| Japanese My Number | `MYNUMBER` | 12 digits whose check digit is valid under the official formula (総務省令第85号 第5条). Without the word マイナンバー/個人番号 or a grouped format it is shown as "maybe" |
| 7-digit bank-account-like numbers | `ACCOUNT` | only next to `口座`, `普通`, `当座` or "account no." |
| Card numbers | `CARD` | 14 to 19 digits that pass the Luhn check (the checksum card numbers use) |
| Long random-looking strings | `SECRET` | mixed letters and digits with high randomness. Shown with a dashed "maybe" border |
| Your own words | `CUSTOM`, `MANUAL` | "Always hide" list and "Hide selection" |

**What it does not find on its own:** personal names, company names and street addresses written in normal sentences, key formats that are not in the list, encoded secrets (Base64, URL-encoded), Japanese phone numbers written only with spaces, and anything inside images or PDFs. Use **Always hide** or **Hide selection** for those, and read box 2 before copying.

## Privacy: where your text goes

- **Nowhere.** The page has a strict Content Security Policy (CSP: a rule list inside the page that tells the browser what it may load). It blocks every network request, and it only lets the page's own script run.
- **Memory only.** The table that links labels to real values lives only in this tab's memory. paste-safe does not use `localStorage`, `sessionStorage`, IndexedDB or cookies (the places where web pages can save data). Closing or reloading the tab erases everything. **Clear everything (free memory)** erases it right away and also empties the clipboard if paste-safe copied something.
- **You can check:** the file is plain, readable HTML and JavaScript. The automated tests check that it contains no network or storage calls, and the offline-proof audit below watched it in a real browser.
- Browser extensions can read pages you open. Use paste-safe in a browser profile you trust.

## Results we measured

| Check | Result |
|---|---|
| Automated tests | **38 tests pass**: 17 engine tests, 7 randomized round-trip tests (900 documents in 3 label styles plus 7 kinds of AI label changes on 200 documents each), 4 accuracy tests, 5 build checks, 5 real-browser tests that open `index.html` from disk |
| Detection on synthetic data ([report](reports/accuracy.md)) | held-out set: recall **99.94%** (1,773 of 1,774 items fully hidden), precision **100%**, 0 false positives in 2,569 lines. Dev set: 100% / 100%. 0 detections on 100 lines of look-alike text |
| Zero network ([offline-proof](https://github.com/proofgauge/offline-proof) audit) | **PASS** in a normal and an offline pass with a 13-step click-through ([report](reports/offline-proof/report.md)) |
| Can the audit see faults? ([control](reports/offline-proof-control.md)) | Copies with a planted request were caught (**FAIL**) every time the CSP was removed; with the CSP kept, the planted script was refused by the browser |

**Important:** the accuracy numbers come from **made-up text** generated by our own test code, using formats we thought of. Real text contains other formats, so these numbers do not mean paste-safe catches everything. One real bug was found by the randomized tests during development (a Windows path backslash next to a label) and fixed before release.

## Similar tools

Other people have published tools with the same idea, including several also called paste-safe or SafePaste, as browser apps, extensions and command-line tools. paste-safe does not claim to be the first or the only one. What it focuses on: one file that works offline from your disk, a Japanese and English screen, Japanese personal-info rules with official check digits, a label table kept in memory only, a published synthetic accuracy report, and an independent zero-network audit.

## For developers

You need Node.js 22 or newer (Node.js runs JavaScript outside the browser).

```sh
git clone https://github.com/proofgauge/paste-safe.git
cd paste-safe
npm ci
npx playwright-core install chromium-headless-shell   # the browser used by the tests
npm test                                              # build check + all 38 tests
```

- Edit files in `src/`, then run `npm run build`. It writes `index.html` (the engine, text, code and CSS inlined, plus a CSP with SHA-256 hashes of the inline blocks). `npm test` fails if `index.html` is out of date.
- `npm run eval` re-creates [reports/accuracy.md](reports/accuracy.md).
- `OFFLINE_PROOF_CLI=/path/to/offline-proof/dist/cli.js node scripts/offline-audit.js` re-runs the audit and the control experiment.
- `src/engine.js` is a pure library (no DOM, no network): `detect(text, options)`, `mask(text, options, session)`, `restore(reply, session)`.

## Words used here

- **Mask / masking:** replacing a secret with a label so the AI never sees the real value.
- **Label:** a placeholder such as `[EMAIL_1]`. The same value always gets the same label within one tab.
- **Label table:** the list that links each label to its real value. It exists only in this tab's memory.
- **Recall / precision:** recall is the share of things that should be hidden and were hidden; precision is the share of hidden things that really needed hiding.
- **False positive:** something hidden that did not need hiding.

## Disclaimer

paste-safe is provided "as is", without warranty of any kind. Pattern-based detection is never 100%: it can miss items or flag harmless text. Technology, key formats and rules change, so nothing is absolute. Always check the result with your own eyes before pasting it into an AI chat. The author accepts no liability for any damage, data loss, leaked API keys or other secrets, or any resulting claims.

## License

[MIT](LICENSE)
