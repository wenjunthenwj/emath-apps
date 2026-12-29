/* E Math Apps hub: progress tracker.
   Every app page loads this file. It keeps one progress record per app in
   this browser's localStorage, which the hub page (index.html) reads.
   - visits, first/last visit and time spent (counted only while the tab is visible)
   - "Check" button presses and "New question" presses (practice activity)
   - Test yourself results, reported by each app with HubProgress.test(score, max, part)
   save.js keeps a signed-in student's progress in Firebase and brings it back on any device.
   Also sent, for signed-in students only: Test yourself stars to the
   teacher's Star Tracker sheet, and practice progress to the teacher dashboard (live.js). */
(function () {
  'use strict';
  var KEY = 'emathhub.v1';
  var params = new URLSearchParams(location.search);
  // Math Battles loads apps with ?mb=1: never record those.
  var off = params.get('mb') === '1';
  // ...but let the battle bridge set the app up, before any of the app's own scripts run
  if (off) (function () {
    var me = document.currentScript, src = me && me.src ? new URL('battle-bridge.js', me.src).href : '../battle-bridge.js';
    document.write('<script src="' + src + '"><\/script>');
  })();

  // Saved progress (save.js): runs before any of the app's own scripts, so the app opens with this student's progress
  if (!off) (function () {
    var me = document.currentScript, src = me && me.src ? new URL('save.js', me.src).href : '../save.js';
    document.write('<script src="' + src + '"><\/script>');
  })();

  function load() {
    try { var d = JSON.parse(localStorage.getItem(KEY)); if (d && d.apps) return d; } catch (e) {}
    return { v: 1, apps: {}, self: {} };
  }
  function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }

  // id = "<repo>/<app folder>", e.g. "emath-apps/sets"
  function appId() {
    var m = location.pathname.match(/\/([^\/]+)\/([^\/]+)\/(?:index\.html)?$/);
    return m ? m[1] + '/' + m[2] : 'unknown';
  }
  var ID = appId();

  function rec(d) {
    var a = d.apps[ID];
    if (!a) a = d.apps[ID] = { visits: 0, first: Date.now(), last: 0, ms: 0, checks: 0, newq: 0, tests: [] };
    return a;
  }
  function update(fn) { if (off) return; var d = load(); fn(rec(d), d); save(d); }

  // visit
  update(function (a) { a.visits++; a.last = Date.now(); });

  // time on page, while visible, in 15 s chunks
  var since = document.visibilityState === 'visible' ? Date.now() : 0;
  function flush() {
    if (!since) return;
    var now = Date.now(), add = Math.min(now - since, 60000);
    since = document.visibilityState === 'visible' ? now : 0;
    if (add > 0) update(function (a) { a.ms += add; a.last = now; });
  }
  setInterval(flush, 15000);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') since = Date.now(); else flush();
  });
  addEventListener('pagehide', flush);

  // live.js (teacher dashboard) listens for these
  function tell(what, detail) { try { dispatchEvent(new CustomEvent('hub:' + what, { detail: detail })); } catch (e) {} }

  // practice activity: presses of "Check..." and "New question" buttons
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('button');
    if (!b) return;
    var t = (b.textContent || '').trim().toLowerCase();
    if (/^check\b/.test(t)) { update(function (a) { a.checks++; }); tell('check'); }
    else if (/^(new question|next question|new)\b/.test(t)) update(function (a) { a.newq++; });
  }, true);

  // Light mode everywhere (the apps' dark styles only apply without data-theme="light")
  // Ignore the computer's dark mode: any script asking (prefers-color-scheme: dark) is told no
  try {
    var mm = window.matchMedia;
    if (mm) window.matchMedia = function (q) {
      if (/prefers-color-scheme\s*:\s*dark/i.test(String(q))) return mm.call(window, 'not all');
      if (/prefers-color-scheme\s*:\s*light/i.test(String(q))) return mm.call(window, 'all');
      return mm.call(window, q);
    };
  } catch (e) {}
  var root = document.documentElement;
  if (!root.dataset.theme) root.dataset.theme = 'light';
  root.style.colorScheme = 'light';

  // Name and class from the hub sign-in: fill every Test yourself name/class box
  // each time one appears, so students never have to type them in an app.
  var PROFILE_KEY = 'mathhub.profile';
  function profile() {
    try { var p = JSON.parse(localStorage.getItem(PROFILE_KEY)); if (p && p.name) return p; } catch (e) {}
    return null;
  }
  var NAME_IDS = ['tName', 'tname', 'tyName', 'rc-tname', 't-name'];
  var CLASS_IDS = ['tClass', 'tclass', 'tcls', 'tyCls', 'tyClass', 'rc-tclass', 't-cls'];
  var filled = typeof WeakSet === 'function' ? new WeakSet() : null;
  function visible(el) { return !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length); }
  function put(el, v) {
    if (!el || !filled || el.tagName !== 'INPUT') return;
    if (!visible(el)) { filled.delete(el); return; }
    if (filled.has(el)) return;
    filled.add(el);
    if (el.value === v) return;
    el.value = v;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }
  var queued = false;
  function fillWho() {
    queued = false;
    var p = profile(); if (!p) return;
    NAME_IDS.forEach(function (id) { put(document.getElementById(id), p.name); });
    CLASS_IDS.forEach(function (id) { put(document.getElementById(id), p.cls || ''); });
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(fillWho); } }
  function watch() {
    if (!document.body) return;
    new MutationObserver(queue).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'class', 'style', 'open'] });
    document.addEventListener('click', function () { setTimeout(queue, 60); }, true);
    queue();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch); else watch();

  // Answer boxes: the box jumps out of a power after its first digit, so x^1/2 used to give x¹ over 2.
  // Typing / (or tapping the fraction key) straight after a power of 1 goes back in: the fraction is the power.
  // (x^-1/2 stays in the power by itself, and x^3/3 is still x³ over 3.)
  function halfPower(mf) {
    try {
      if (mf.readOnly || !mf.selectionIsCollapsed) return;
      if (/\^(1|\{1\})$/.test(mf.getValue(0, mf.position, 'latex'))) mf.executeCommand('moveToPreviousChar');
    } catch (e) {}
  }
  document.addEventListener('keydown', function (e) {
    var t = e.target;
    if (e.key === '/' && t && t.tagName === 'MATH-FIELD' && !e.ctrlKey && !e.metaKey && !e.altKey) halfPower(t);
  }, true);
  if (window.customElements) customElements.whenDefined('math-field').then(function () {
    var P = customElements.get('math-field').prototype, run = P.executeCommand, ins = P.insert, F = /^\\frac\{#[@0]\}/;
    P.executeCommand = function (c) { if (Array.isArray(c) && c[0] === 'insert' && F.test(c[1])) halfPower(this); return run.apply(this, arguments); };
    P.insert = function (s) { if (F.test(s)) halfPower(this); return ins.apply(this, arguments); };
  });

  /* ---------- Square roots ----------
     Every root in every app is drawn here as ONE shape: the sign and the bar are cut from the same box, so they
     always join and always fit what is under them (powers, fractions, drag boxes, input boxes).
     The √ character stays in the page for screen readers and for code that reads the text, but it is not shown.
       .hubs  the √ character (hidden)      .hubv  what is under the root (draws the sign and the bar)
       .hubp  a wrapper that holds only the root      .hub3  cube root
     An app may write a root as √5, √x, √(...), or as √ followed by an element with a top border. */
  var RADCSS = '.hubs{display:inline-block!important;position:static!important;width:0!important;height:auto!important;min-width:0!important;margin:0!important;padding:0!important;overflow:hidden!important;font-size:0!important;line-height:0!important;background:none!important;transform:none!important}' +
    '.hubv{position:relative!important;top:auto!important;transform:none!important;border-top:0!important;margin:0 .06em 0 .04em!important;padding:.17em .1em 0 .66em!important;white-space:nowrap!important;text-decoration:none!important;--ht:max(1.3px,.065em)}' +
    '.hubv:not(.hubf){display:inline-block!important;vertical-align:baseline!important;line-height:1.15!important}' +
    '.hubv.hubt:not(.hubf){padding-top:.3em!important}' +
    '.hubv.hubf{padding:.32em .22em .1em .74em!important}' +
    '.hubv::before{content:"";position:absolute;left:0;top:0;right:0;bottom:0;width:auto;height:auto;margin:0;border:0;background:currentColor;pointer-events:none;-webkit-print-color-adjust:exact;print-color-adjust:exact;' +
      'clip-path:polygon(0 calc(100% - .43em),.15em calc(100% - .53em),.285em calc(100% - .17em),.56em 0,100% 0,100% var(--ht),calc(.56em + .05em) var(--ht),.315em 100%,.235em 100%,.105em calc(100% - .42em),.025em calc(100% - .37em))}' +
    '.hubv.hub3::after{content:"3";position:absolute;left:.06em;top:.1em;font-size:.55em;line-height:1;font-style:normal}' +
    '.hubp{display:inline-flex!important;align-items:baseline!important;vertical-align:baseline!important;padding-left:0!important;white-space:nowrap!important}' +
    '.hubp.hubf{align-items:center!important;vertical-align:middle!important}';
  var ROOT = /[\u221a\u221b]/, NOROOT = 'script,style,textarea,code,pre,math-field,.katex,[class*="ML__"]', FIELD = 'input,button,select,textarea,math-field,canvas,[contenteditable],[data-slot],.slot,.drop';
  function span(cls) { var s = document.createElement('span'); s.className = cls; return s; }
  // the ")" that closes the "(" at the start of node n (position i), looking along the following siblings
  function closing(n, i) {
    var d = 0;
    for (var x = n; x; x = x.nextSibling, i = 0) {
      if (x.nodeType !== 3) continue;
      for (; i < x.data.length; i++) { if (x.data[i] === '(') d++; else if (x.data[i] === ')' && --d === 0) return { n: x, i: i }; }
    }
    return null;
  }
  function drawRoot(sign, bar, cube) {
    var p = sign.parentElement, field = !!bar.querySelector(FIELD), rest = '';
    sign.classList.add('hubs'); bar.classList.add('hubv');
    bar.classList.toggle('hubf', field); bar.classList.toggle('hubt', !!bar.querySelector('sup')); if (cube) bar.classList.add('hub3');
    // a wrapper made only for this root (it may also hold a small index such as 3)
    if (p !== bar.parentElement) return;
    for (var c = p.firstChild; c; c = c.nextSibling) {
      if (c === sign || c === bar) continue;
      if (c.nodeType === 3) rest += c.data.trim(); else if (c.nodeType === 1 && !/^(ri|rti)$/.test(c.className)) rest += 'x';
    }
    if (!rest && p.tagName === 'SPAN') { p.classList.add('hubp'); p.classList.toggle('hubf', field); }
  }
  // a root in the text of an SVG diagram: the bar is an overline on what is under the root
  function svgRoot(n, i, p) {
    var m = /^(\(([^()]*)\)|\d+(?:\.\d+)?|[A-Za-z\u03c0\u03b8])/.exec(n.data.slice(i + 1));
    if (!m || !/^(text|tspan)$/.test(p.tagName)) return;
    var t = document.createElementNS('http://www.w3.org/2000/svg', 'tspan'), rest = n.splitText(i + 1);
    t.setAttribute('text-decoration', 'overline'); t.textContent = m[2] || m[1];
    rest.deleteData(0, m[1].length); p.insertBefore(t, rest); if (ROOT.test(rest.data)) fixRoot(rest);
  }
  function fixRoot(n) {
    var p = n.parentElement, i, t, cube, sign, bar, m, end, r, next;
    while (p && n.isConnected && (i = n.data.search(ROOT)) >= 0) {
      if (p.closest(NOROOT)) return;
      if (p.namespaceURI !== 'http://www.w3.org/1999/xhtml') { svgRoot(n, i, p); return; }
      t = n.data.slice(i + 1); cube = n.data[i] === '\u221b';
      if (!t.trim()) {
        // √ on its own: what is under the root is the next element
        next = n.nextSibling;
        while (next && next.nodeType === 3 && !next.data.trim()) next = next.nextSibling;
        var own = !next && p.textContent.trim().length === 1;
        if (own) { next = p.nextSibling; while (next && next.nodeType === 3 && !next.data.trim()) next = next.nextSibling; }
        if (!next || next.nodeType !== 1) return;
        var cs = getComputedStyle(next), barred = next.classList.contains('hubv') || (cs.borderTopStyle === 'solid' && parseFloat(cs.borderTopWidth) > 0 && parseFloat(cs.borderBottomWidth) === 0);
        if (!barred && !/^(I|VAR|EM)$/.test(next.tagName) && !next.classList.contains('fr')) return;
        if (own) sign = p;
        else { if (i) n = n.splitText(i); sign = span('hubs'); n.replaceWith(sign); sign.appendChild(n); }
        if (barred) bar = next; else { bar = span('hubv'); next.replaceWith(bar); bar.appendChild(next); }
        drawRoot(sign, bar, cube); return;
      }
      // √(...), √12, √x written in the text
      if (p.closest('.lcd')) return;
      if (t[0] === '(') {
        end = closing(n, i + 1); if (!end) { n = n.splitText(i + 1); continue; }
        r = document.createRange(); r.setStart(n, i + 2); r.setEnd(end.n, end.i);
        bar = span('hubv'); bar.appendChild(r.extractContents());
        n.deleteData(i + 1, 1);
        if (end.n === n) n.deleteData(i + 1, 1); else end.n.deleteData(0, 1);
      } else {
        m = /^(\d+(?:[.,]\d+)*|[A-Za-z\u03c0\u03b8\u25a1\u25a0])/.exec(t); if (!m) { n = n.splitText(i + 1); continue; }   // a √ on its own, such as "the √ key"
        bar = span('hubv'); bar.textContent = m[1]; n.deleteData(i + 1, m[1].length);
      }
      var tail = n.splitText(i + 1), glyph = i ? n.splitText(i) : n, w = span('hubp');
      sign = span('hubs'); glyph.replaceWith(w); sign.appendChild(glyph); w.appendChild(sign); w.appendChild(bar);
      drawRoot(sign, bar, cube); findRoots(bar);
      n = tail; p = n.parentElement;
    }
  }
  function findRoots(el) {
    if (el.nodeType === 3) { if (ROOT.test(el.data)) fixRoot(el); return; }
    if (el.nodeType !== 1 && el.nodeType !== 11 || !ROOT.test(el.textContent)) return;
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), list = [], n;
    while ((n = w.nextNode())) if (ROOT.test(n.data)) list.push(n);
    list.forEach(function (x) { try { fixRoot(x); } catch (e) { if (window.console) console.warn('Square root', e); } });
  }
  function watchRoots(where) {
    var st = document.createElement('style'); st.textContent = RADCSS;
    (where === document.body ? document.head : where).appendChild(st);
    // runs before the page is painted, so a plain √ is never seen
    new MutationObserver(function (recs) {
      recs.forEach(function (r) {
        if (r.type === 'characterData') { if (r.target.isConnected) findRoots(r.target); return; }
        r.addedNodes.forEach(function (x) { if (x.isConnected) findRoots(x); });
      });
    }).observe(where, { subtree: true, childList: true, characterData: true });
    findRoots(where);
  }
  // Trigo Master draws its Graphs tab in a shadow root
  var attach = Element.prototype.attachShadow;
  if (attach) Element.prototype.attachShadow = function () {
    var sr = attach.apply(this, arguments); if (this.tagName !== 'MATH-FIELD' && this.tagName.indexOf('MATHLIVE') < 0) watchRoots(sr); return sr;
  };
  function startRoots() { if (document.body) watchRoots(document.body); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startRoots); else startRoots();

  // Look back: finished steps keep their question, options and pictures (also in Math Battles)
  (function () {
    var me = document.currentScript, lb = document.createElement('script'), ap = document.createElement('script');
    lb.src = me && me.src ? new URL('lookback.js', me.src).href : '../lookback.js'; lb.defer = true;
    (document.head || document.documentElement).appendChild(lb);
    // Answer pictures: what a finished question looks like (graphs, number lines, dot diagrams)
    ap.src = lb.src.replace('lookback.js', 'answer-picture.js'); ap.charset = 'utf-8';
    (document.head || document.documentElement).appendChild(ap);
    // Confetti: half a second, silent, when the student solves a question (also in Math Battles)
    var cf = document.createElement('script'); cf.src = lb.src.replace('lookback.js', 'confetti.js'); cf.charset = 'utf-8';
    (document.head || document.documentElement).appendChild(cf);
    // Live progress for the teacher dashboard (signed-in students only)
    if (!off) {
      var lv = document.createElement('script'); lv.src = lb.src.replace('lookback.js', 'live.js'); lv.charset = 'utf-8';
      lv.onload = function () { if (window.HubLive) HubLive.start(ID); };
      (document.head || document.documentElement).appendChild(lv);
    }
  })();

  // Owner mode: name WONJON (spaces ignored) with class axolotl
  function isOwner(p) { return !!p && String(p.name).replace(/\s+/g, '').toLowerCase() === 'wonjon' && String(p.cls).trim().toLowerCase() === 'axolotl'; }
  if (!off && isOwner(profile())) {
    var os = document.createElement('script'); os.src = '../owner.js'; os.defer = true;
    (document.head || document.documentElement).appendChild(os);
  }

  // "Back to hub" button in every app
  function homeButton() {
    if (off || document.getElementById('hubHome')) return;
    var st = document.createElement('style');
    st.textContent = '#hubHome{position:fixed;left:12px;bottom:12px;z-index:2147482999;display:inline-flex;align-items:center;gap:6px;background:#6b3fd4;color:#fff;border:1.5px solid #6b3fd4;border-radius:999px;padding:7px 13px 7px 10px;font:700 13px/1.2 "Atkinson Hyperlegible","Segoe UI",system-ui,sans-serif;text-decoration:none;box-shadow:0 4px 14px rgba(20,30,60,.16)}#hubHome:hover{background:#5a31bd;border-color:#5a31bd}#hubHome svg{width:16px;height:16px}@media (max-width:600px){#hubHome{padding:8px;left:8px;bottom:8px}#hubHome span{display:none}}@media print{#hubHome{display:none}}';
    document.head.appendChild(st);
    var a = document.createElement('a'); a.id = 'hubHome'; a.href = '../'; a.title = 'Back to the E Math Revision Hub';
    a.innerHTML = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9.5 10 3l7 6.5"/><path d="M5 8.5V17h10V8.5"/></svg><span>E Math hub</span>';
    document.body.appendChild(a);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', homeButton); else homeButton();

  /* ---------- Stars: 1 to 3 stars for every Test yourself ----------
     3 stars above 90%, 2 stars above 50%, 1 star above 20%.
     When the student is signed in on the hub, the result is also sent to the
     teacher's Star Tracker sheet (Google Apps Script web app at STARS_URL),
     which keeps each student's best stars in column "<chapter>A", e.g. 11A
     (Sec 4 uses E1 to E6, because the S4 tab is shared with A Math). */
  var STARS_URL = 'https://script.google.com/macros/s/AKfycbx_knMmVfLbVoeQFuoUsRaoLhwaG8rj0ZJHBrT12Z-XZqGeoE8IX7pJ0mG0UgxH2iQ/exec';
  var OUTBOX = 'emathhub.starsOutbox';
  function starsFor(p) { return p > 90 ? 3 : p > 50 ? 2 : p > 20 ? 1 : 0; }
  // E Math: [Sec level, chapter] for each app folder; the class's first digit must match the Sec level
  var CH = { 'prime-factors': [1, 1], 'negative-numbers': [1, 2], approximation: [1, 3], algebra: [1, 4], 'linear-equations': [1, 5], 'linear-graphs': [1, 6],
    'number-patterns': [1, 7], percentage: [1, 8], 'ratio-rate': [1, 9], 'angles-polygons': [1, 10], 'area-volume': [1, 12], 'data-handling': [1, 14],
    'simultaneous-equations': [2, 1], inequalities: [2, 2], 'expansion-factorisation': [2, 3], proportion: [2, 7], 'pyramids-cones-spheres': [2, 11], 'statistical-diagrams': [2, 13],
    'quadratic-equations': [3, 1], indices: [3, 3], 'coordinate-geometry': [3, 4], 'graphs-of-functions': [3, 5], trigonometry: [3, 6], 'arc-sector-radian': [3, 8], 'similarity-congruence': [3, 9], 'circle-properties': [3, 11],
    sets: [4, 1], probability: [4, 2], 'data-analysis': [4, 3], matrices: [4, 4], vectors: [4, 5], prwc: [4, 6] };
  function secChapter(part) {
    var folder = ID.split('/')[1], base = CH[folder]; if (!base) return null;
    var sec = base[0], ch = base[1], m = /chapter\s*(\d{1,2})/i.exec(part || '');
    if (m) ch = +m[1];
    if (folder === 'inequalities' && /sec\s*3/i.test(part || '')) sec = 3;
    return { sec: sec, ch: ch };
  }
  // Star Tracker column: <chapter>A (11A), except Sec 4, whose tab is shared with A Math,
  // so E Math Sec 4 chapters go to their own columns E1 to E6.
  function colFor(sc) { return sc.sec === 4 ? 'E' + sc.ch : sc.ch + 'A'; }
  function chapterOf(part) { var s = secChapter(part); return s ? s.ch : null; }
  function bestStars(part) {
    var d = load(), a = d.apps[ID], b = 0;
    (a && a.tests || []).forEach(function (t) { if ((t.p || '') === (part || '') && t.m > 0) b = Math.max(b, starsFor(100 * t.s / t.m)); });
    return b;
  }
  function outbox() { try { return JSON.parse(localStorage.getItem(OUTBOX)) || []; } catch (e) { return []; } }
  function setOutbox(q) { try { localStorage.setItem(OUTBOX, JSON.stringify(q.slice(-30))); } catch (e) {} }
  function sendOne(item) {
    return fetch(STARS_URL, { method: 'POST', mode: 'no-cors', keepalive: true, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(item) });
  }
  var flushing = false;
  function flushOutbox() {
    if (!STARS_URL || flushing || off) return;
    var q = outbox(); if (!q.length) return;
    flushing = true;
    var item = q[0];
    sendOne(item).then(function () {
      setOutbox(outbox().filter(function (x) { return x.id !== item.id; }));
      flushing = false; flushOutbox();
    }, function () { flushing = false; });
  }
  var otherLevel = 0;
  function queueStars(stars, pct, part) {
    otherLevel = 0;
    var p = profile(), sc = secChapter(part), ch = sc && sc.ch;
    if (!p || !ch || stars < 1 || isOwner(p)) return false;
    // only send to the Star Tracker tab for the student's own level (class 1C2 -> Sec 1)
    var lvl = (String(p.cls || '').match(/\d/) || [''])[0];
    if (!lvl || +lvl !== sc.sec) { otherLevel = sc.sec; return false; }
    var q = outbox();
    q.push({ id: Date.now() + '-' + Math.random().toString(36).slice(2, 7), name: p.name, cls: p.cls || '', col: colFor(sc), stars: stars, pct: pct, app: 'emath/' + ID.split('/')[1], part: part || '', when: new Date().toISOString() });
    setOutbox(q);
    flushOutbox();
    return true;
  }
  addEventListener('online', flushOutbox);
  setTimeout(flushOutbox, 1500);

  var STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.2l-5.9 3.2 1.3-6.5L2.5 9.4l6.6-.8z"/></svg>';
  function showStars(stars, pct, best, prev, part, sent) {
    if (off) return;
    var old = document.getElementById('hubStars'); if (old) old.remove();
    if (!document.getElementById('hubStarsCss')) {
      var st = document.createElement('style'); st.id = 'hubStarsCss';
      st.textContent = '#hubStars{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;background:rgba(20,30,60,.28);font-family:"Atkinson Hyperlegible","Segoe UI",system-ui,sans-serif;animation:hsF .2s ease}' +
        '#hubStars .hs-card{background:#fff;color:#1b2440;border-radius:18px;box-shadow:0 18px 50px rgba(20,30,60,.3);padding:22px 26px 18px;width:min(92vw,360px);text-align:center;animation:hsP .35s cubic-bezier(.2,1.4,.4,1)}' +
        '#hubStars h2{margin:0 0 2px;font:800 1.25rem/1.2 "Bricolage Grotesque","Atkinson Hyperlegible",system-ui,sans-serif}' +
        '#hubStars .hs-sub{margin:0 0 10px;color:#5a6580;font-size:.9rem}' +
        '#hubStars .hs-row{display:flex;justify-content:center;gap:8px;margin:6px 0 8px}' +
        '#hubStars .hs-row svg{width:52px;height:52px;fill:#e4e8f1;stroke:#c9d1e3;stroke-width:1;transform:scale(.6);opacity:.5;transition:transform .35s cubic-bezier(.2,1.6,.4,1),opacity .3s,fill .3s}' +
        '#hubStars .hs-row svg.on{fill:#f5b301;stroke:#d99800;transform:scale(1);opacity:1}' +
        '#hubStars .hs-pct{font:800 1.6rem/1 "Bricolage Grotesque",system-ui,sans-serif;color:#6b3fd4}' +
        '#hubStars .hs-msg{margin:8px 0 4px;font-size:.95rem}' +
        '#hubStars .hs-note{margin:6px 0 0;font-size:.8rem;color:#5a6580}' +
        '#hubStars .hs-key{display:flex;justify-content:center;gap:10px;margin:10px 0 0;font-size:.76rem;color:#5a6580;flex-wrap:wrap}' +
        '#hubStars button{margin-top:14px;background:#6b3fd4;color:#fff;border:0;border-radius:10px;padding:9px 22px;font:700 .95rem/1 inherit;cursor:pointer}' +
        '#hubStars button:focus-visible{outline:3px solid #9db4f0;outline-offset:2px}' +
        '@keyframes hsF{from{opacity:0}}@keyframes hsP{from{transform:scale(.85);opacity:0}}@media print{#hubStars{display:none}}';
      document.head.appendChild(st);
    }
    var msg = ['Keep going. Try the Practice tab, then have another go.', 'Good start! Review the questions you missed and try again.', 'Well done! Score above 90% for 3 stars.', 'Excellent! Full 3 stars.'][stars];
    var bestTxt = best > stars ? 'Your best is still ' + best + (best === 1 ? ' star' : ' stars') + '. Your best result is the one that counts.' : (stars > prev && prev > 0 ? 'New best! Up from ' + prev + (prev === 1 ? ' star.' : ' stars.') : '');
    var who = profile();
    var note = !who ? 'Sign in on the E Math hub with your name and class so your stars are counted.' : (sent ? 'Sent to your teacher\'s Star Tracker as ' + who.name.replace(/[<>&]/g, '') + '. Only your best stars count.' : otherLevel ? 'This is a Sec ' + otherLevel + ' topic, so these stars stay on this device and are not sent to your teacher.' : '');
    var w = document.createElement('div'); w.id = 'hubStars'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', 'Test result: ' + stars + ' of 3 stars');
    w.innerHTML = '<div class="hs-card"><h2>' + (stars ? 'You earned ' + stars + (stars === 1 ? ' star' : ' stars') : 'No stars this time') + '</h2>' +
      '<p class="hs-sub">' + (part ? String(part).replace(/[<>&]/g, '') : 'Test yourself') + '</p>' +
      '<div class="hs-row">' + STAR + STAR + STAR + '</div><div class="hs-pct">' + pct + '%</div>' +
      '<p class="hs-msg">' + msg + '</p>' + (bestTxt ? '<p class="hs-note"><b>' + bestTxt + '</b></p>' : '') + (note ? '<p class="hs-note">' + note + '</p>' : '') +
      '<div class="hs-key"><span>★ above 20%</span><span>★★ above 50%</span><span>★★★ above 90%</span></div>' +
      '<button type="button">See my results</button></div>';
    function close() { w.remove(); document.removeEventListener('keydown', esc, true); }
    function esc(e) { if (e.key === 'Escape') close(); }
    w.addEventListener('click', function (e) { if (e.target === w || e.target.tagName === 'BUTTON') close(); });
    document.addEventListener('keydown', esc, true);
    document.body.appendChild(w);
    var svgs = w.querySelectorAll('.hs-row svg');
    for (var i = 0; i < stars; i++) (function (el, k) { setTimeout(function () { el.classList.add('on'); }, 250 + 280 * k); })(svgs[i], i);
    setTimeout(function () { var b = w.querySelector('button'); if (b) b.focus({ preventScroll: true }); }, 60);
  }

  window.HubProgress = {
    isOwner: function () { return isOwner(profile()); },
    profile: profile,
    id: ID,
    stars: starsFor,
    /* Called by an app when a Test yourself is submitted.
       score and max in marks (each question is worth 10), part = which test, if the app has several. */
    test: function (score, max, part) {
      score = Number(score) || 0; max = Number(max) || 0;
      if (!(max > 0)) return;
      var pct = Math.round(1000 * score / max) / 10, stars = starsFor(100 * score / max);
      var prev = bestStars(part);
      update(function (a) {
        a.tests.push({ s: Math.round(score * 10) / 10, m: max, p: part ? String(part) : '', t: Date.now(), st: stars });
        // a very long history drops its oldest result, but never the best one of a test
        while (a.tests.length > 200) {
          var top = {}; a.tests.forEach(function (t) { var k = t.p || ''; if (!top[k] || t.s / t.m > top[k].s / top[k].m) top[k] = t; });
          var i = 0; while (i < a.tests.length - 1 && top[a.tests[i].p || ''] === a.tests[i]) i++;
          a.tests.splice(i, 1);
        }
      });
      tell('test', { part: part ? String(part) : '', pct: pct });
      var sent = !off && STARS_URL && stars > prev ? queueStars(stars, pct, part) : false;
      setTimeout(function () { showStars(stars, Math.round(pct), Math.max(prev, stars), prev, part, sent); }, 500);
    }
  };
})();
