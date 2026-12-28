/* E Math Apps hub: progress tracker.
   Every app page loads this file. It keeps one progress record per app in
   this browser's localStorage, which the hub page (index.html) reads.
   - visits, first/last visit and time spent (counted only while the tab is visible)
   - "Check" button presses and "New question" presses (practice activity)
   - Test yourself results, reported by each app with HubProgress.test(score, max, part)
   Progress stays on this device (use Export/Import on the hub to move it).
   The only thing sent anywhere is a signed-in student's Test yourself stars,
   to the teacher's Star Tracker sheet. */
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

  // practice activity: presses of "Check..." and "New question" buttons
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('button');
    if (!b) return;
    var t = (b.textContent || '').trim().toLowerCase();
    if (/^check\b/.test(t)) update(function (a) { a.checks++; });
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

  // Square roots written as √(...) in an app's text: draw a real radical with a bar over the whole expression
  function radHTML(h) {
    var out = '', i = 0, changed = false;
    while (i < h.length) {
      var k = h.indexOf('\u221a(', i);
      if (k < 0) { out += h.slice(i); break; }
      // find the matching ")" counting only brackets outside tags
      var depth = 0, j = k + 1, inTag = false, end = -1;
      for (; j < h.length; j++) {
        var c = h[j];
        if (c === '<') inTag = true; else if (c === '>') inTag = false;
        else if (!inTag && c === '(') depth++;
        else if (!inTag && c === ')') { depth--; if (depth === 0) { end = j; break; } }
      }
      if (end < 0) { out += h.slice(i); break; }
      out += h.slice(i, k) + '<span class="hubrad"><span class="hubrs">\u221a</span><span class="hubrb">' + radHTML(h.slice(k + 2, end)) + '</span></span>';
      i = end + 1; changed = true;
    }
    return changed ? out : h;
  }
  var SKIP = 'script,style,textarea,code,pre,svg,math-field,[contenteditable]';
  function fixRoots() {
    if (!document.body || document.body.innerHTML.indexOf('\u221a(') < 0) return;
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: function (n) { return n.nodeValue.indexOf('\u221a') >= 0 ? 1 : 3; } });
    var els = [], n;
    while ((n = w.nextNode())) {
      var e = n.parentElement;
      if (!e || e.closest(SKIP)) continue;
      // climb until the bracket closes inside the element (at most 4 levels)
      for (var up = 0; up < 4 && e && e !== document.body; up++) {
        if (e.innerHTML.indexOf('\u221a(') >= 0 && radHTML(e.innerHTML) !== e.innerHTML) break;
        e = e.parentElement;
      }
      if (!e || e === document.body || els.indexOf(e) >= 0) continue;
      if (e.querySelector('input,button,select,textarea,math-field,canvas,iframe,[contenteditable]')) continue;
      els.push(e);
    }
    els.forEach(function (e) { var h = radHTML(e.innerHTML); if (h !== e.innerHTML) e.innerHTML = h; });
  }
  var rq = false;
  function queueRoots() { if (!rq) { rq = true; setTimeout(function () { rq = false; try { fixRoots(); } catch (e) {} }, 30); } }
  function watchRoots() {
    if (!document.body) return;
    var st = document.createElement('style');
    st.textContent = '.hubrad{white-space:nowrap}.hubrs{display:inline-block;transform:scaleY(1.12);transform-origin:bottom}.hubrb{display:inline-block;border-top:.075em solid currentColor;padding:.1em .12em 0 .04em;margin-left:-.02em;line-height:1.05}';
    document.head.appendChild(st);
    new MutationObserver(queueRoots).observe(document.body, { subtree: true, childList: true, characterData: true });
    queueRoots();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watchRoots); else watchRoots();

  // Look back: finished steps keep their question, options and pictures (also in Math Battles)
  (function () {
    var me = document.currentScript, lb = document.createElement('script'), ap = document.createElement('script');
    lb.src = me && me.src ? new URL('lookback.js', me.src).href : '../lookback.js'; lb.defer = true;
    (document.head || document.documentElement).appendChild(lb);
    // Answer pictures: what a finished question looks like (graphs, number lines, dot diagrams)
    ap.src = lb.src.replace('lookback.js', 'answer-picture.js'); ap.charset = 'utf-8';
    (document.head || document.documentElement).appendChild(ap);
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
        if (a.tests.length > 50) a.tests = a.tests.slice(-50);
      });
      var sent = !off && STARS_URL && stars > prev ? queueStars(stars, pct, part) : false;
      setTimeout(function () { showStars(stars, Math.round(pct), Math.max(prev, stars), prev, part, sent); }, 500);
    }
  };
})();
