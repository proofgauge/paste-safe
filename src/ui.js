/* paste-safe UI. Everything stays in this tab's memory: no storage, no network. */
(function () {
  'use strict';
  var E = window.PasteSafeEngine;
  var $ = function (id) { return document.getElementById(id); };
  var state = {
    lang: (navigator.language || '').toLowerCase().indexOf('ja') === 0 ? 'ja' : 'en',
    session: E.createSession(),
    ignore: [], manual: [],
    lastMask: null, lastRestore: null,
    copiedSomething: false, sampleUsed: false
  };
  var CATS = E.CATEGORIES;

  function T() { return PS_TEXT[state.lang]; }

  // Built at run time so the file contains no key-shaped literal. Obviously fake.
  function sampleKey() { return 'xai-' + 'FAKEdemo' + '0000' + 'NotARealKey' + '9x7Q2sample'; }

  function setText(id, s) { var el = $(id); if (el) el.textContent = s; }

  function buildCats() {
    var box = $('cats');
    if (box.childNodes.length) return;
    CATS.forEach(function (c) {
      var lab = document.createElement('label');
      var cb = document.createElement('input');
      cb.type = 'checkbox'; cb.checked = true; cb.id = 'cat-' + c; cb.setAttribute('data-cat', c);
      cb.addEventListener('change', rerunIfMasked);
      var sp = document.createElement('span'); sp.id = 't-cat_' + c;
      lab.appendChild(cb); lab.appendChild(document.createTextNode(' ')); lab.appendChild(sp);
      box.appendChild(lab);
    });
  }

  function applyLang() {
    var t = T();
    document.documentElement.lang = state.lang;
    ['tagline', 'privacy', 's1', 's1Help', 's2', 's2Help', 'outLabel', 'checkNote', 's3', 's3Help', 'sampleReplyNote', 's4',
      'advanced', 'catTitle', 'alwaysHide', 'neverHide', 'styleLabel', 'shield', 'discTitle', 'disc'].forEach(function (k) { setText('t-' + k, t[k]); });
    CATS.forEach(function (c) { setText('t-cat_' + c, t['cat_' + c]); });
    setText('sample', t.sample); setText('mask', t.maskBtn); setText('hide-selection', t.hideSel);
    setText('copy-masked', t.copyMasked); setText('sample-reply', t.sampleReply); setText('copy-restored', t.copyRestored);
    setText('clear', t.clear);
    $('input').placeholder = t.inputPh; $('reply').placeholder = t.replyPh;
    $('lang-ja').setAttribute('aria-pressed', String(state.lang === 'ja'));
    $('lang-en').setAttribute('aria-pressed', String(state.lang === 'en'));
    $('lang-group').setAttribute('aria-label', t.langLabel);
    setText('footer', t.footer.replace('{v}', E.VERSION));
    updateIgnoreButton(); updateMem();
    if (state.lastMask) renderMask(); 
    if (state.lastRestore) renderRestore();
  }

  function options() {
    var cats = {};
    CATS.forEach(function (c) { cats[c] = $('cat-' + c).checked; });
    var lines = function (id) { return $(id).value.split('\n'); };
    return { categories: cats, alwaysHide: lines('always-hide'), neverHide: lines('never-hide'),
      manual: state.manual, ignore: state.ignore, style: $('label-style').value };
  }

  function status(msg) { $('status').textContent = msg || ''; }

  function updateMem() { setText('mem', T().mem(E.sessionSize(state.session))); }

  function updateIgnoreButton() {
    var b = $('reset-ignore');
    b.hidden = state.ignore.length === 0;
    b.textContent = T().resetIgnore + ' ' + T().ignoredCount(state.ignore.length);
  }

  function catName(sp) { var n = T().names; return sp.maybe ? n.maybe : (n[sp.category] || sp.category); }

  function clearNode(n) { while (n.firstChild) n.removeChild(n.firstChild); }

  function renderMask() {
    var r = state.lastMask, t = T(), shield = $('shield').checked;
    var prev = $('preview'), out = $('output');
    clearNode(prev); clearNode(out);
    if (!r) { setText('summary', ''); return; }
    var text = r.source, pos = 0;
    r.spans.forEach(function (sp, i) {
      prev.appendChild(document.createTextNode(text.slice(pos, sp.start)));
      var m = document.createElement('mark');
      m.className = 'c-' + sp.category + (sp.maybe ? ' maybe' : '');
      m.textContent = shield ? sp.label : sp.value;
      m.title = t.tip(sp.label, catName(sp));
      m.tabIndex = 0;
      m.setAttribute('role', 'button');
      m.setAttribute('data-i', String(i));
      prev.appendChild(m);
      pos = sp.end;
    });
    prev.appendChild(document.createTextNode(text.slice(pos)));
    pos = 0;
    r.maskedSpans.forEach(function (sp) {
      out.appendChild(document.createTextNode(r.masked.slice(pos, sp.start)));
      var m = document.createElement('mark');
      m.className = 'c-' + sp.category + (sp.maybe ? ' maybe' : '');
      m.textContent = r.masked.slice(sp.start, sp.end);
      out.appendChild(m);
      pos = sp.end;
    });
    out.appendChild(document.createTextNode(r.masked.slice(pos)));
    var parts = [];
    Object.keys(r.counts).forEach(function (k) { parts.push((t.names[k] || k) + ' ' + r.counts[k]); });
    setText('summary', t.found(parts.join(' / ')));
  }

  function runMask(quiet) {
    var text = $('input').value;
    if (!text.trim()) { state.lastMask = null; renderMask(); if (!quiet) status(T().nothingToMask); return null; }
    var r = E.mask(text, options(), state.session);
    r.source = text;
    state.lastMask = r;
    renderMask(); updateMem();
    if (!quiet) status(r.spans.length ? T().masked(r.spans.length) : T().nothingFound);
    return r;
  }

  function rerunIfMasked() { if (state.lastMask) runMask(true); }

  function copyText(text, fromEl) {
    function fallback() {
      var ok = false;
      try {
        var ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch (e) { ok = false; }
      if (ok) { state.copiedSomething = true; status(T().copied); }
      else {
        if (fromEl) { var sel = window.getSelection(); var rg = document.createRange(); rg.selectNodeContents(fromEl); sel.removeAllRanges(); sel.addRange(rg); }
        status(T().copyFail);
      }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { state.copiedSomething = true; status(T().copied); }, fallback);
    } else fallback();
  }

  function selectionInPreview() {
    var sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return '';
    var prev = $('preview');
    var rg = sel.getRangeAt(0);
    if (!prev.contains(rg.commonAncestorContainer)) return '';
    return sel.toString().trim();
  }

  function renderRestore() {
    var r = state.lastRestore, t = T(), shield = $('shield').checked;
    var box = $('restored'), rep = $('report');
    clearNode(box); clearNode(rep);
    if (!r) return;
    var pos = 0;
    r.restored.forEach(function (x) {
      box.appendChild(document.createTextNode(r.text.slice(pos, x.start)));
      var m = document.createElement('mark');
      m.textContent = shield ? t.hiddenValue : r.text.slice(x.start, x.end);
      m.title = x.key;
      box.appendChild(m);
      pos = x.end;
    });
    box.appendChild(document.createTextNode(r.text.slice(pos)));
    function block(cls, title, items) {
      var d = document.createElement('div'); d.className = cls;
      var h = document.createElement('h3'); h.textContent = title; d.appendChild(h);
      if (items) {
        var ul = document.createElement('ul');
        items.forEach(function (s) { var li = document.createElement('li'); var c = document.createElement('code'); c.textContent = s[0]; li.appendChild(c); if (s[1]) li.appendChild(document.createTextNode(' → ' + s[1])); ul.appendChild(li); });
        d.appendChild(ul);
      }
      rep.appendChild(d);
    }
    if (r.unknown.length) block('bad', t.repUnknown, r.unknown.map(function (u) { return [u.found]; }));
    else block('ok', t.repOk);
    if (r.fixed.length) block('warn', t.repFixed, r.fixed.map(function (f) { return [f.found, E.formatLabel(f.key, 'square')]; }));
    if (r.missing.length) block('warn', t.repMissing, r.missing.map(function (k) { return [E.formatLabel(k, state.session.style)]; }));
  }

  function runRestore(quiet) {
    var reply = $('reply').value;
    if (!reply.trim()) { if (!quiet) status(T().noReply); return null; }
    if (E.sessionSize(state.session) === 0) { status(T().noMap); }
    var r = E.restore(reply, state.session);
    state.lastRestore = r;
    renderRestore();
    if (!quiet && E.sessionSize(state.session) > 0) status(T().restoredMsg(r.restored.length));
    return r;
  }

  function sampleReplyLabels() {
    var s = state.session, st = s.style;
    var find = function (type, pred) {
      var key = null;
      s.byLabel.forEach(function (v, k) { if (!key && v.type === type && pred(v.value)) key = k; });
      return key;
    };
    var key = find('API_KEY', function (v) { return v === sampleKey(); }) || 'API_KEY_1';
    var email = find('EMAIL', function (v) { return /example-shop\.test$/.test(v); }) || 'EMAIL_1';
    var phone = find('PHONE', function () { return true; }) || 'PHONE_1';
    var user = find('USER', function () { return true; }) || 'USER_1';
    return {
      key: E.formatLabel(key, st),
      emailLower: email.toLowerCase(),
      phoneJp: '【' + phone + '】',
      pathSpaced: '[ ' + user + ' ]'
    };
  }

  function clearAll() {
    ['input', 'reply'].forEach(function (id) { $(id).value = ''; });
    $('always-hide').value = ''; $('never-hide').value = '';
    E.clearSession(state.session);
    state.session = E.createSession();
    state.ignore = []; state.manual = []; state.lastMask = null; state.lastRestore = null; state.sampleUsed = false;
    renderMask(); renderRestore(); updateIgnoreButton(); updateMem();
    $('sample-reply').hidden = true; $('t-sampleReplyNote').hidden = true;
    var sel = window.getSelection(); if (sel) sel.removeAllRanges();
    if (state.copiedSomething && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText('').then(function () { state.copiedSomething = false; status(T().clearedClip); }, function () { status(T().cleared); });
    } else status(T().cleared);
  }

  function init() {
    buildCats();
    $('lang-ja').addEventListener('click', function () { state.lang = 'ja'; applyLang(); });
    $('lang-en').addEventListener('click', function () { state.lang = 'en'; applyLang(); });
    $('sample').addEventListener('click', function () {
      $('input').value = T().sampleText(sampleKey());
      state.sampleUsed = true;
      $('sample-reply').hidden = false; $('t-sampleReplyNote').hidden = false;
      runMask();
    });
    $('mask').addEventListener('click', function () { runMask(); });
    $('copy-masked').addEventListener('click', function () {
      var r = runMask(true);
      if (!r) { status(T().nothingToMask); return; }
      copyText(r.masked, $('output'));
    });
    $('preview').addEventListener('click', function (ev) {
      var m = ev.target.closest ? ev.target.closest('mark') : null;
      if (!m || !state.lastMask) return;
      var sp = state.lastMask.spans[+m.getAttribute('data-i')];
      if (!sp) return;
      if (sp.category === 'manual') state.manual = state.manual.filter(function (v) { return v !== sp.value; });
      else state.ignore.push(sp.value);
      runMask(true); updateIgnoreButton();
      status(T().unmasked($('shield').checked ? sp.label : sp.value));
    });
    $('preview').addEventListener('keydown', function (ev) {
      if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.tagName === 'MARK') { ev.preventDefault(); ev.target.click(); }
    });
    $('hide-selection').addEventListener('mousedown', function (ev) { ev.preventDefault(); });
    $('hide-selection').addEventListener('click', function () {
      var v = selectionInPreview();
      if (!v) { status(T().selectFirst); return; }
      state.manual.push(v);
      state.ignore = state.ignore.filter(function (x) { return x !== v; });
      runMask(true); updateIgnoreButton();
      status(T().manualAdded($('shield').checked ? '…' : v));
    });
    $('reset-ignore').addEventListener('click', function () { state.ignore = []; updateIgnoreButton(); runMask(true); });
    $('sample-reply').addEventListener('click', function () {
      if (!state.lastMask) runMask(true);
      $('reply').value = T().sampleReplyText(sampleReplyLabels());
      runRestore();
    });
    $('copy-restored').addEventListener('click', function () {
      var r = runRestore(true);
      if (!r) { status(T().noReply); return; }
      copyText(r.text, $('restored'));
    });
    var inputTimer = null;
    $('input').addEventListener('input', function () {
      clearTimeout(inputTimer);
      inputTimer = setTimeout(function () { if (state.lastMask) runMask(true); }, 300);
    });
    ['always-hide', 'never-hide'].forEach(function (id) { $(id).addEventListener('change', rerunIfMasked); });
    $('label-style').addEventListener('change', function () {
      // A new label style needs a new table, otherwise old and new labels would mix.
      E.clearSession(state.session); state.session = E.createSession(); rerunIfMasked();
    });
    $('shield').addEventListener('change', function () {
      document.body.classList.toggle('shield', $('shield').checked); renderMask(); renderRestore();
    });
    $('clear').addEventListener('click', clearAll);
    applyLang();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
