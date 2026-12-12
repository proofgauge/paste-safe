/*! paste-safe engine v0.1.0 | MIT License | github.com/proofgauge/paste-safe
 * Pure functions only: no DOM, no storage, no network.
 * detect() finds secrets and personal info, mask() swaps them for labels such as [EMAIL_1],
 * restore() puts the real values back into an AI's reply.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PasteSafeEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var VERSION = '0.1.0';

  // Categories the user can switch on or off.
  var CATEGORIES = ['apikey', 'privatekey', 'password', 'email', 'phone', 'ip', 'path', 'postal', 'mynumber', 'bank', 'card', 'entropy'];

  // Label type -> category.
  var TYPES = {
    API_KEY: 'apikey', TOKEN: 'apikey', AWS_KEY: 'apikey', JWT: 'apikey',
    PRIVATE_KEY: 'privatekey',
    PASSWORD: 'password', CREDENTIAL: 'password',
    EMAIL: 'email', PHONE: 'phone', IP: 'ip', MAC: 'ip', USER: 'path',
    POSTAL: 'postal', MYNUMBER: 'mynumber', ACCOUNT: 'bank', CARD: 'card',
    SECRET: 'entropy', CUSTOM: 'custom', MANUAL: 'manual'
  };
  var TYPE_NAMES = Object.keys(TYPES);
  var COMPRESSED = {};
  TYPE_NAMES.forEach(function (t) { COMPRESSED[t.replace(/_/g, '')] = t; });

  var STYLES = {
    square: function (k) { return '[' + k + ']'; },
    angle: function (k) { return '<' + k + '>'; },
    curly: function (k) { return '{{' + k + '}}'; }
  };

  // ---------- helpers ----------

  // Full-width ASCII (U+FF01..U+FF5E) -> ASCII and U+3000 -> space. Same length, so indexes stay valid.
  function normalize(text) {
    var out = '';
    for (var i = 0; i < text.length; i++) {
      var c = text.charCodeAt(i);
      if (c >= 0xFF01 && c <= 0xFF5E) out += String.fromCharCode(c - 0xFEE0);
      else if (c === 0x3000) out += ' ';
      else out += text[i];
    }
    return out;
  }

  function digitsOf(s) { return s.replace(/\D/g, ''); }

  function luhnValid(num) {
    var d = digitsOf(num);
    if (d.length < 14 || d.length > 19) return false;
    if (/^(\d)\1+$/.test(d)) return false;
    var sum = 0, dbl = false;
    for (var i = d.length - 1; i >= 0; i--) {
      var x = d.charCodeAt(i) - 48;
      if (dbl) { x *= 2; if (x > 9) x -= 9; }
      sum += x; dbl = !dbl;
    }
    return sum % 10 === 0;
  }

  // My Number check digit (総務省令第85号 第5条):
  // 11 - (sum of Pn*Qn mod 11); 0 when the remainder is 0 or 1.
  // Pn: n-th digit counted from the right of the first 11 digits. Qn: n+1 (n<=6), n-5 (n>=7).
  function myNumberCheckDigit(d11) {
    var sum = 0;
    for (var n = 1; n <= 11; n++) {
      var p = d11.charCodeAt(11 - n) - 48;
      var q = n <= 6 ? n + 1 : n - 5;
      sum += p * q;
    }
    var r = sum % 11;
    return r <= 1 ? 0 : 11 - r;
  }
  function myNumberValid(num) {
    var d = digitsOf(num);
    if (d.length !== 12) return false;
    return myNumberCheckDigit(d.slice(0, 11)) === d.charCodeAt(11) - 48;
  }

  function shannon(s) {
    var freq = {}, i, h = 0;
    for (i = 0; i < s.length; i++) freq[s[i]] = (freq[s[i]] || 0) + 1;
    for (var k in freq) { var p = freq[k] / s.length; h -= p * Math.log(p) / Math.LN2; }
    return h;
  }

  var PLACEHOLDER_VALUE = /^(?:x{3,}|\*{3,}|\.{3,}|-{3,}|#{3,}|null|none|nil|true|false|undefined|empty|changeme|change_me|password|passwd|secret|token|example|dummy|sample|test|redacted|hidden|masked|your[_\-]?\w*|my[_\-]?\w*|<[^>]*>?|\$\{?[\w.]*\}?|\{\{.*|%[\w]+%?|process\.env.*|os\.environ.*|env\(.*)$/i;
  var LABEL_LIKE = /^[\[<{(]*[A-Z][A-Z_]*_\d+[\]>})]*$/;

  function lineContextBefore(text, start, len) {
    return text.slice(Math.max(0, start - len), start);
  }

  // ---------- rules (higher in the list = higher priority) ----------
  // re must use the 'g' and 'd' flags. group: which capture group is the sensitive part (0 = whole match).
  var RULES = [
    { id: 'private-key', type: 'PRIVATE_KEY', re: /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----/gd },
    { id: 'anthropic', type: 'API_KEY', re: /(?<![A-Za-z0-9_\-])sk-ant-[A-Za-z0-9_\-]{20,}/gd },
    { id: 'openai', type: 'API_KEY', re: /(?<![A-Za-z0-9_\-])sk-(?:proj-|svcacct-|admin-)?[A-Za-z0-9_\-]{20,}/gd },
    { id: 'xai', type: 'API_KEY', re: /(?<![A-Za-z0-9_\-])xai-[A-Za-z0-9_\-]{20,}/gd },
    { id: 'github', type: 'TOKEN', re: /(?<![A-Za-z0-9_])(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,})/gd },
    { id: 'gitlab', type: 'TOKEN', re: /(?<![A-Za-z0-9_\-])glpat-[A-Za-z0-9_\-]{20,}/gd },
    { id: 'slack', type: 'TOKEN', re: /(?<![A-Za-z0-9_\-])xox[abprs]-[A-Za-z0-9\-]{10,}/gd },
    { id: 'stripe', type: 'API_KEY', re: /(?<![A-Za-z0-9_])(?:sk|rk|pk)_(?:live|test)_[A-Za-z0-9]{16,}/gd },
    { id: 'google', type: 'API_KEY', re: /(?<![A-Za-z0-9_\-])AIza[0-9A-Za-z_\-]{35}(?![A-Za-z0-9_\-])/gd },
    { id: 'aws-access-key', type: 'AWS_KEY', re: /(?<![A-Za-z0-9])(?:AKIA|ASIA)[A-Z0-9]{16}(?![A-Za-z0-9])/gd },
    { id: 'aws-secret', type: 'AWS_KEY', group: 1, re: /aws_secret_access_key["']?\s*[:=]\s*["']?([A-Za-z0-9\/+]{40})(?![A-Za-z0-9\/+])/gid },
    { id: 'jwt', type: 'JWT', re: /(?<![A-Za-z0-9_\-])eyJ[A-Za-z0-9_\-]{8,}\.[A-Za-z0-9_\-]{8,}\.[A-Za-z0-9_\-]{8,}/gd },
    { id: 'bearer', type: 'TOKEN', group: 1, re: /\bBearer\s+([A-Za-z0-9\-._~+\/]{16,}=*)/gd },
    { id: 'url-credentials', type: 'CREDENTIAL', group: 1, re: /\b[a-zA-Z][a-zA-Z0-9+.\-]*:\/\/([^\s:\/@"'<>]+:[^\s@\/"'<>]+)@/gd,
      check: function (v) { var pw = v.slice(v.indexOf(':') + 1); return !PLACEHOLDER_VALUE.test(pw); } },
    { id: 'password-context', type: 'PASSWORD', group: 1,
      re: /(?<![A-Za-z0-9])(?:password|passwd|passphrase|pwd|pass|secret|client[_\-]?secret|api[_\-]?key|apikey|access[_\-]?token|auth[_\-]?token|refresh[_\-]?token|token|パスワード|暗証番号)["']?[ \t]*[:=][ \t]*["']?([^\s"'\x60,;<>(){}\[\]]{4,})/gid,
      check: function (v) { return !PLACEHOLDER_VALUE.test(v) && !LABEL_LIKE.test(v) && !/^\d{1,6}$/.test(v); } },
    { id: 'email', type: 'EMAIL', re: /(?<![A-Za-z0-9._%+\-])[A-Za-z0-9._%+\-]+@[A-Za-z0-9\-]+(?:\.[A-Za-z0-9\-]+)*\.[A-Za-z]{2,}(?![A-Za-z0-9\-])/gd,
      check: function (v) { return !/@(?:[\w\-]+\.)*example\.(?:com|org|net)$/i.test(v) && !/@example$/i.test(v); } },
    { id: 'card', type: 'CARD', re: /(?<![\d\-])(?:\d[ \-]?){12,18}\d(?![\d\-])/gd, check: luhnValid },
    { id: 'mynumber', type: 'MYNUMBER', re: /(?<![\d\-])\d{4}[ \-]?\d{4}[ \-]?\d{4}(?![\d\-])/gd,
      check: function (v) { return myNumberValid(v); },
      maybe: function (v, text, start) {
        var ctx = /マイナンバー|個人番号|my\s*number/i.test(lineContextBefore(text, start, 30));
        var grouped = /[ \-]/.test(v);
        return !(ctx || grouped);
      } },
    { id: 'phone-jp', type: 'PHONE', re: /(?<![\d\-+.])(?:\+81[ \-]?\(?0?\d{1,4}\)?[ \-]?\d{1,4}[ \-]|(?:\(0\d{1,4}\) ?|0\d{1,4}-)\d{1,4}-)\d{3,4}(?![\d\-.])/gd,
      check: function (v) {
        var d = digitsOf(v);
        if (/^\+81/.test(v)) { d = d.slice(2).replace(/^0/, ''); return d.length === 9 || d.length === 10; }
        return d.charAt(0) === '0' && (d.length === 10 || d.length === 11);
      } },
    { id: 'phone-jp-mobile', type: 'PHONE', re: /(?<!\d)0[789]0\d{8}(?!\d)/gd },
    { id: 'phone-context', type: 'PHONE', group: 1, re: /(?:tel|phone|fax|電話|携帯)[^\d\n]{0,8}(0\d{9,10})(?!\d)/gid },
    { id: 'phone-us', type: 'PHONE', re: /(?<![\w+)])(?:\+1[ \-.]?)?\(\d{3}\) ?\d{3}-\d{4}(?!\d)/gd },
    { id: 'phone-intl', type: 'PHONE', re: /(?<![\w+])\+(?!81)\d{1,3}[ \-.]?(?:\(\d{1,4}\)[ \-.]?)?\d{1,4}(?:[ \-.]\d{2,4}){1,4}(?!\d)/gd,
      check: function (v) { var n = digitsOf(v).length; return n >= 8 && n <= 15; } },
    { id: 'mac', type: 'MAC', re: /(?<![0-9A-Fa-f:\-])[0-9A-Fa-f]{2}(?:([:\-])[0-9A-Fa-f]{2})(?:\1[0-9A-Fa-f]{2}){4}(?![0-9A-Fa-f:\-])/gd },
    { id: 'ipv4', type: 'IP', re: /(?<![\d.vV])(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(?![\d]|\.\d)/gd,
      check: function (v) { return !/^(?:127\.|0\.0\.0\.0$|255\.)/.test(v); } },
    { id: 'ipv6', type: 'IP', re: /(?<![0-9A-Fa-f:])(?:(?:[0-9A-Fa-f]{1,4}:){7}[0-9A-Fa-f]{1,4}|(?:[0-9A-Fa-f]{1,4}:){1,6}:(?:[0-9A-Fa-f]{1,4}:){0,5}[0-9A-Fa-f]{1,4})(?![0-9A-Fa-f:])/gd,
      check: function (v) { return v !== '::1' && /[a-fA-F]/.test(v) || /::/.test(v) && v.split(':').length >= 4; } },
    { id: 'user-path', type: 'USER', group: 1,
      re: /(?:\/home\/|\/Users\/|\b[A-Za-z]:(?:\\{1,2}|\/)(?:Users|Documents and Settings)(?:\\{1,2}|\/))([^\/\\\s"'<>:|*?]+)/gd,
      check: function (v) { return !/^(?:Public|Shared|Default|Default User|All Users|user|username|USERNAME|you|me|name|yourname|your_name|<[^>]*>|%\w+%|\$\w+|\$\{\w+\}|\.\.\.|\*)$/i.test(v); } },
    { id: 'postal', type: 'POSTAL', group: 1, re: /(?:〒|郵便番号|postal\s*code|zip\s*code|zip)[ \t]*[:]?[ \t]*(\d{3}-?\d{4})(?!\d)/gid },
    { id: 'postal-address', type: 'POSTAL', group: 1, re: /(?<![\d\-])(\d{3}-\d{4})(?![\d\-])(?=[ \t]*(?:東京都|北海道|(?:京都|大阪)府|[^\s\d]{2,3}県))/gd },
    { id: 'bank', type: 'ACCOUNT', group: 1, re: /(?:口座番号|口座|普通預金|普通|当座|account\s*(?:no\.?|number|#))[ \t:#]*(?:[^\d\n]{0,8})?(?<!\d)(\d{7})(?!\d)/gid },
    { id: 'entropy', type: 'SECRET', maybe: true,
      re: /(?<![A-Za-z0-9_\-+\/=])[A-Za-z0-9_\-+\/=]{24,}(?![A-Za-z0-9_\-+\/=])/gd,
      check: function (v, text, start) {
        if (/(?:^|[^A-Za-z0-9])sha(?:256|384|512)-$/.test(text.slice(Math.max(0, start - 8), start))) return false;
        if (/^sha(?:256|384|512)-/i.test(v)) return false;
        var segs = v.split(/[\-_]/);
        if (segs.length >= 3 && segs.every(function (x) { return x.length <= 10; })) return false;
        if (v.indexOf('/') >= 0 && (v.charAt(0) === '/' || v.indexOf('//') >= 0 || /\/[a-z]{2,}\//.test(v))) return false;
        var up = (v.match(/[A-Z]/g) || []).length, lo = (v.match(/[a-z]/g) || []).length, di = (v.match(/\d/g) || []).length;
        return up >= 2 && lo >= 2 && di >= 3 && shannon(v) >= 4.0;
      } }
  ];

  function ruleCategory(rule) { return TYPES[rule.type]; }

  function defaultOptions() {
    var cats = {};
    CATEGORIES.forEach(function (c) { cats[c] = true; });
    return { categories: cats, alwaysHide: [], neverHide: [], manual: [], ignore: [], style: 'square' };
  }

  function mergeOptions(o) {
    var d = defaultOptions();
    if (!o) return d;
    if (o.categories) for (var k in o.categories) d.categories[k] = !!o.categories[k];
    ['alwaysHide', 'neverHide', 'manual', 'ignore'].forEach(function (k) { if (Array.isArray(o[k])) d[k] = o[k].slice(); });
    if (o.style && STYLES[o.style]) d.style = o.style;
    return d;
  }

  function cleanList(list) {
    var seen = {}, out = [];
    (list || []).forEach(function (w) {
      w = String(w == null ? '' : w).replace(/\r/g, '');
      if (!w.trim()) return;
      w = w.trim();
      if (!seen[w]) { seen[w] = 1; out.push(w); }
    });
    return out.sort(function (a, b) { return b.length - a.length; });
  }

  // Finds the spans to hide. Returns [{start, end, value, type, category, rule, maybe}] sorted by start.
  function detect(text, options) {
    var opt = mergeOptions(options);
    text = String(text == null ? '' : text);
    var norm = normalize(text);
    var taken = new Uint8Array(text.length);
    var spans = [];
    var never = {};
    cleanList(opt.neverHide).concat(cleanList(opt.ignore)).forEach(function (w) { never[w.toLowerCase()] = 1; });

    function free(s, e) { for (var i = s; i < e; i++) if (taken[i]) return false; return true; }
    function take(s, e, info) {
      if (e <= s || !free(s, e)) return false;
      var value = text.slice(s, e);
      if (never[value.toLowerCase()] || never[value.trim().toLowerCase()]) return false;
      for (var i = s; i < e; i++) taken[i] = 1;
      info.start = s; info.end = e; info.value = value;
      spans.push(info);
      return true;
    }
    function exact(list, type, category, rule) {
      cleanList(list).forEach(function (w) {
        var from = 0, i;
        while ((i = text.indexOf(w, from)) >= 0) {
          take(i, i + w.length, { type: type, category: category, rule: rule, maybe: false });
          from = i + w.length;
        }
      });
    }

    // 1) the user's own choices first
    exact(opt.manual, 'MANUAL', 'manual', 'manual');
    exact(opt.alwaysHide, 'CUSTOM', 'custom', 'always-hide');

    // 2) built-in rules in priority order
    for (var r = 0; r < RULES.length; r++) {
      var rule = RULES[r];
      var cat = ruleCategory(rule);
      if (!opt.categories[cat]) continue;
      rule.re.lastIndex = 0;
      var m;
      while ((m = rule.re.exec(norm)) !== null) {
        if (m[0].length === 0) { rule.re.lastIndex++; continue; }
        var g = rule.group || 0;
        if (!m.indices || !m.indices[g]) continue;
        var s = m.indices[g][0], e = m.indices[g][1];
        var v = norm.slice(s, e);
        if (rule.check && !rule.check(v, norm, s)) continue;
        var maybe = typeof rule.maybe === 'function' ? rule.maybe(v, norm, s) : !!rule.maybe;
        take(s, e, { type: rule.type, category: cat, rule: rule.id, maybe: maybe });
      }
    }
    spans.sort(function (a, b) { return a.start - b.start; });
    return spans;
  }

  // ---------- sessions and labels ----------

  function createSession() {
    return { byValue: new Map(), byLabel: new Map(), counters: {}, reserved: {}, lastLabels: [], style: 'square' };
  }

  function sessionSize(session) { return session.byLabel.size; }

  function clearSession(session) {
    session.byValue.clear(); session.byLabel.clear();
    session.counters = {}; session.reserved = {}; session.lastLabels = [];
  }

  function formatLabel(key, style) { return (STYLES[style] || STYLES.square)(key); }

  // Labels already written in the user's text are never reused, so restore cannot touch them.
  function reserveExisting(session, text) {
    var re = /([A-Z][A-Z_]*?)_(\d{1,6})(?!\d)/g, m;
    while ((m = re.exec(text)) !== null) {
      var t = m[1];
      if (!TYPES[t]) continue;
      var n = parseInt(m[2], 10);
      var key = t + '_' + n;
      if (session.byLabel.has(key)) continue;
      (session.reserved[t] = session.reserved[t] || {})[n] = 1;
    }
  }

  function labelFor(session, type, value) {
    var vk = type + '\u0001' + value;
    var key = session.byValue.get(vk);
    if (key) return key;
    var n = session.counters[type] || 0;
    var res = session.reserved[type] || {};
    do { n++; } while (res[n]);
    session.counters[type] = n;
    key = type + '_' + n;
    session.byValue.set(vk, key);
    session.byLabel.set(key, { type: type, n: n, value: value });
    return key;
  }

  // Masks the text. The session keeps label <-> value pairs in memory only.
  function mask(text, options, session) {
    var opt = mergeOptions(options);
    session = session || createSession();
    session.style = opt.style;
    text = String(text == null ? '' : text);
    reserveExisting(session, normalize(text));
    var spans = detect(text, opt);
    var out = '', pos = 0, used = [], usedSet = {};
    var maskedSpans = [];
    spans.forEach(function (sp) {
      var key = labelFor(session, sp.type, sp.value);
      var label = formatLabel(key, opt.style);
      out += text.slice(pos, sp.start);
      var mStart = out.length;
      out += label;
      pos = sp.end;
      sp.key = key; sp.label = label;
      maskedSpans.push({ start: mStart, end: out.length, key: key, label: label, type: sp.type, category: sp.category, maybe: sp.maybe });
      if (!usedSet[key]) { usedSet[key] = 1; used.push(key); }
    });
    out += text.slice(pos);
    session.lastLabels = used;
    var counts = {};
    spans.forEach(function (sp) { var c = sp.maybe ? 'maybe' : sp.category; counts[c] = (counts[c] || 0) + 1; });
    return { masked: out, spans: spans, maskedSpans: maskedSpans, labels: used, counts: counts };
  }

  // ---------- restore ----------

  var OPEN = '(\\\\?(?:\\{\\{|[\\[<{(【〈《「『]))';
  var CLOSE = '(\\\\?(?:\\}\\}|[\\]>})】〉》」』]))';
  var TYPE_ALT = TYPE_NAMES.slice().sort(function (a, b) { return b.length - a.length; })
    .map(function (t) { return t.split('_').join('(?:\\\\?[_\\- ])?'); }).join('|');
  var RESTORE_SRC = '(?:' + OPEN + '[ \\t]*)?(?<![A-Za-z0-9_])(' + TYPE_ALT + ')(\\\\?[_\\-]|[ \\t]+|)0*(\\d{1,6})(?![0-9])(?:[ \\t]*' + CLOSE + ')?';
  var UNKNOWN_RE = /[\[<{(【]\s*([A-Z][A-Z0-9]*(?:_[A-Z0-9]+)*_\d{1,6})\s*[\]>})】]/g;

  // Puts real values back. Never guesses: a label that is not in this session is reported, not replaced.
  function restore(reply, session) {
    reply = String(reply == null ? '' : reply);
    session = session || createSession();
    var norm = normalize(reply);
    var re = new RegExp(RESTORE_SRC, 'gid');
    var hits = [], m;
    while ((m = re.exec(norm)) !== null) {
      var open = m[1], typeText = m[2], sep = m[3], num = m[4], close = m[5];
      var bracketed = !!(open && close);
      var sepIsLoose = sep === '' || /^[ \t]+$/.test(sep);
      if (sepIsLoose && !bracketed) continue;
      var type = COMPRESSED[typeText.toUpperCase().replace(/[^A-Z]/g, '')];
      if (!type) continue;
      var key = type + '_' + parseInt(num, 10);
      var s, e;
      if (bracketed) {
        s = m.index; e = m.index + m[0].length;
        // A backslash counts as a Markdown escape only when both brackets are escaped (\[EMAIL\_1\]).
        // Otherwise it belongs to the text, for example a Windows path C:\Users\[USER_1].
        var oEsc = open.charAt(0) === '\\', cEsc = close.charAt(0) === '\\';
        if (oEsc && !cEsc) s += 1;
      }
      else { s = m.indices[2][0]; e = m.indices[4][1]; }
      var found = reply.slice(s, e);
      var entry = session.byLabel.get(key);
      var upperExact = /^[A-Z_]+$/.test(typeText) && (sep === '_' || bracketed);
      if (!entry) {
        if (bracketed || upperExact) hits.push({ start: s, end: e, found: found, key: key, known: false });
        continue;
      }
      hits.push({ start: s, end: e, found: found, key: key, known: true, value: entry.value,
        exact: found === formatLabel(key, session.style) });
    }
    var out = '', pos = 0, restored = [], fixed = [], unknown = [], seen = {};
    hits.forEach(function (h) {
      if (!h.known) { unknown.push({ found: h.found, key: h.key }); return; }
      out += reply.slice(pos, h.start);
      var st = out.length;
      out += h.value;
      pos = h.end;
      restored.push({ start: st, end: out.length, key: h.key, found: h.found, exact: h.exact });
      if (!h.exact) fixed.push({ found: h.found, key: h.key });
      seen[h.key] = 1;
    });
    out += reply.slice(pos);
    // Label-like text with a type we do not know, for example [NAME_1] invented by the AI.
    var um;
    UNKNOWN_RE.lastIndex = 0;
    while ((um = UNKNOWN_RE.exec(norm)) !== null) {
      var us = um.index, ue = um.index + um[0].length;
      var overlaps = hits.some(function (h) { return h.start < ue && us < h.end; });
      if (!overlaps) unknown.push({ found: reply.slice(us, ue), key: um[1] });
    }
    var missing = (session.lastLabels || []).filter(function (k) { return !seen[k]; });
    return { text: out, restored: restored, fixed: fixed, unknown: unknown, missing: missing };
  }

  return {
    VERSION: VERSION, CATEGORIES: CATEGORIES, TYPES: TYPES, RULES: RULES,
    normalize: normalize, luhnValid: luhnValid, myNumberCheckDigit: myNumberCheckDigit, myNumberValid: myNumberValid,
    shannon: shannon, defaultOptions: defaultOptions,
    detect: detect, mask: mask, restore: restore,
    createSession: createSession, clearSession: clearSession, sessionSize: sessionSize, formatLabel: formatLabel
  };
});
