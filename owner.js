/* Owner mode for the E Math apps.
   Loaded by progress.js only when the hub sign-in is the owner's.
   Adds a floating Owner toolbar to every app:
   - Reveal step / Solve whole question: uses the app's own Show solution buttons,
     so every part and step becomes finished and can be clicked in any order.
   - Clicking a locked step or part reveals everything before it, then opens it.
   - Test yourself: swap the current question for a new example, or solve it.
   - Question types: an overview of every tab and level with live examples. */
(function () {
  'use strict';
  if (window.__ownerMode) return; window.__ownerMode = true;

  var ID = (window.HubProgress && HubProgress.id) || '';
  var DEFAULT = {
    tabs: '#tabs button',
    levels: '#levels button, [data-l], [data-level], [data-lvl]:not([data-lvl="explore"]), #lv button, #diffBox button, [data-mode="easy"], [data-mode="medium"], [data-mode="hard"]',
    q: '#qText, #qcard .qtext, .qtext, p.stem, .stem, .prompt, #qd',
    tag: '#qcard .tag'
  };
  var CFG = {
    'amath/linear-law': { tabs: '.seg [data-mode]', levels: '.seg.lvl [data-level]', q: 'p.stem' },
    'amath/calculus': { tabs: '#tabs [data-c], .dmenu [data-k], #tabs [data-m]', levels: '#lv button', q: '#qd' },
    'amath/rates-of-change': { tabs: '', levels: '.modes [data-mode]', q: '.qtext' },
    'amath/trigonometry': { tabs: '#tabs [data-tab]', levels: '.lvl [data-lvl]:not([data-lvl="explore"])', q: '.prompt, #qcard .qtext, .qtext, .qhead, .qcard h3' },
    'amath/partial-fractions': { levels: '#levels [data-l]' },
    'emath-apps/expansion-factorisation': { q: '#paper .big', tag: '#paper .eyebrow > span:first-child' },
    'emath-apps/prwc': { tabs: '#tabs [role=tab]', levels: '.lvls [data-l]', q: '.stem' },
    'emath-apps/circle-properties': { tabs: '#map button', levels: '#diffBox button:not(#dExp)', q: '#ask', tag: '#thmName' }
  };
  var C = Object.assign({}, DEFAULT, CFG[ID] || {});

  var FULL = /^(show full solution|show full working)\b/i;
  var REVEAL = /^(show (full solution|solution|me|full solution|worked solution|answers?|proof|the answer|working|model proof)|show me how|reveal( answer| solution)?|give up)\b/i;
  var ADVANCE = /^(next step|next part|continue|go on|next ▸|next →|carry on|on to part|try part|got it, next step)/i;
  var NEWQ = /^(new question|next question|new problem|next diagram)/i;

  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  function vis(el) { return !!(el && (el.offsetWidth || el.offsetHeight || el.getClientRects().length)); }
  function txt(el) { return (el.textContent || '').replace(/\s+/g, ' ').trim(); }
  function inBar(el) { return !!(el.closest && el.closest('#ownerBar, #ownerPanel')); }
  // the page plus any same-origin embedded app (Trigo Master's Graphs tab is an iframe)
  function docs() {
    var out = [document];
    Array.prototype.forEach.call(document.querySelectorAll('iframe'), function (f) {
      try { if (vis(f) && f.contentDocument && f.contentDocument.body) out.push(f.contentDocument); } catch (e) {}
    });
    // and open shadow roots (Trigo Master's Graphs tab)
    Array.prototype.forEach.call(document.querySelectorAll('*'), function (el) { if (el.shadowRoot && vis(el)) out.push(el.shadowRoot); });
    return out;
  }
  function all(sel) {
    var out = [];
    docs().forEach(function (d) { out.push.apply(out, d.querySelectorAll(sel)); });
    return out;
  }
  function buttons(re) {
    return all('button, [role=button], a.btn').filter(function (b) {
      return vis(b) && !b.disabled && !inBar(b) && re.test(txt(b));
    });
  }
  function click(el) { lastLabel = txt(el).slice(0, 40); el.click(); }

  /* ---------- reveal / solve ---------- */
  var lastReveal = null;
  var tried = typeof WeakSet === 'function' ? new WeakSet() : { has: function () { return false; }, add: function () {} };
  var CHOICES = '.choices button, .opts button, .options button, .mcq button, [role=radiogroup] button, .chips button, .ld-choices button';
  function revealOnce() {
    var a = buttons(ADVANCE);
    if (a.length) { click(a[0]); return true; }
    var f = buttons(FULL);
    if (f.length) { click(f[0]); return true; }
    if (appStep()) return true;
    var b = buttons(REVEAL);
    if (b.length) {
      // "Show me" that only fills in the answer: press Check next
      if (b[0] === lastReveal && lastReveal.isConnected) {
        var box = b[0].closest('.acts, .ld-acts, .act, .btns, .row, div') || document;
        var ck = Array.prototype.filter.call(box.querySelectorAll('button'), function (x) { return vis(x) && !x.disabled && /^check\b/i.test(txt(x)); })[0] || buttons(/^check\b/i)[0];
        lastReveal = null;
        if (ck) { click(ck); return true; }
        // "Show me" that only highlights the right choice: tap it
        var hi = all(CHOICES + ', .choice').filter(function (x) {
          return vis(x) && !x.disabled && !inBar(x) && /\b(ok|right|correct|answer|good|hl|shown|reveal)\b/.test(x.className);
        })[0];
        if (hi) { click(hi); return true; }
        if (pickChoice()) return true;
      }
      lastReveal = b[0]; click(b[0]); return true;
    }
    // a step with no Show solution button: try the choices until the right one is accepted
    if (partStep()) return true;
    if (fakeTestShow()) return true;
    if (ghostShow()) return true;
    if (provoke()) return true;
    return pickChoice();
  }
  /* the apps' own "show this step" functions, where they have them */
  var lastApp = null, appRepeat = 0;
  function appStep() {
    var fn = null, key = null;
    // Linear Law: walk the rearranging route to Y = mX + c
    try {
      if (typeof S !== 'undefined' && S && S.M && typeof S.M.pathTo === 'function' && !S.step1done) {
        var path = S.M.pathTo();
        if (path && path.length) { path.forEach(function (a) { S.M.apply(a); }); return true; }
      }
    } catch (e) { console.warn('owner route', e); }
    try { if (typeof S !== 'undefined' && S && typeof S.showFn === 'function') { fn = S.showFn; key = 'step:' + S.si + ':' + txt(document.querySelector('#scard h3, #scard h4') || document.body).slice(0, 40); } } catch (e) {}
    if (!fn) try {
      if (typeof tActive === 'function' && !testState()) { var a = tActive(); if (a && typeof a.show === 'function') { fn = a.show; key = a.sec || a.show.toString(); } }
    } catch (e) {}
    // Circle Theorems drill: its Show answer button stays hidden until a wrong try
    if (!fn) {
      var bs = document.getElementById('bShow'), bn = document.getElementById('bNext');
      if (bs && bs.hidden && !(bn && !bn.hidden) && bs.parentElement && vis(bs.parentElement) && !bs.dataset.ownerTried) {
        bs.dataset.ownerTried = '1'; bs.hidden = false; click(bs);
        setTimeout(function () { delete bs.dataset.ownerTried; }, 800);
        return true;
      }
    }
    if (!fn) return false;
    if (key === lastApp) {
      // the answer is filled in but needs Check (e.g. Partial Fractions)
      var ck = buttons(/^check\b/i)[0];
      if (ck && appRepeat === 0) { appRepeat++; click(ck); return true; }
      if (++appRepeat > 2) return false;
    } else { lastApp = key; appRepeat = 0; }
    try { fn(); return true; } catch (e) { console.warn('owner appStep', e); return false; }
  }
  /* apps whose practice mode has no Show solution on some steps but whose
     Test yourself does: borrow the test's helper for one call */
  function fakeTestShow() {
    try {
      if (typeof tHelp !== 'function' || typeof TEST === 'undefined' || TEST) return false;
      if (typeof tCur !== 'function') return false;
      var sid = tCur(); if (!sid) return false;
      if (sid === 'sol') {
        // final answer step: reveal it the way the practice "Show worked solution" does
        if (typeof G !== 'undefined' && G) { G.revealed = true; G.solved = true; G.step = 4; if (typeof render === 'function') render(); return true; }
        return false;
      }
      var fake = { help: { steps: {} }, slots: [], rows: [], i: 0, arm: {}, who: {} };
      TEST = fake;
      try { tHelp('show'); } finally { if (TEST === fake) TEST = null; }
      if (typeof render === 'function') render();
      return true;
    } catch (e) { console.warn('owner fakeTestShow', e); try { TEST = null; } catch (_) {} return false; }
  }
  /* E Math apps built on parts/stages (Probability Paths, Vector Pathfinder,
     Data Analysis Buddy, Into the Matrix): finish the current part the way the
     app's own Show solution does */
  function rerender() {
    ['renderAll'].forEach(function (f) { try { if (typeof window[f] === 'function') return window[f](); } catch (e) {} });
    try { if (typeof renderAll !== 'function') { if (typeof renderSteps === 'function') renderSteps(); if (typeof renderDiagram === 'function') renderDiagram(); if (typeof renderPaper === 'function') renderPaper(); } else renderAll(); } catch (e) { console.warn('owner rerender', e); }
  }
  function partStep() {
    if (testState()) return false;
    try {
      if (typeof G === 'undefined' || !G || G.complete) return false;
      if (typeof activePart === 'function' && typeof completePart === 'function' && G.parts) {
        var p = activePart(); if (!p) return false;
        // first show the app's own worked solution for this part, then finish it
        if ('solOpen' in G && !(G.solOpen && G.solOpen.pi === G.cur) && !p.ownerSol) {
          p.ownerSol = true; G.review = null; G.solOpen = { pi: G.cur, i: 0 }; rerender(); return true;
        }
        var done = G.cur;
        // Vector Pathfinder: give the part its answer route so the finished part can be drawn
        if (ID === 'emath-apps/vectors' && p.t === 'expr' && !p.work && typeof exprSteps === 'function') {
          var keep = G.nb.slice(), r = null;
          try { r = exprSteps(p.from, p.to, p.sym, [], G.cur); } catch (e) { console.warn('owner vectors', e); }
          G.nb = keep;
          if (r) {
            p.result = r; p.work = { from: p.from, to: p.to, stage: 'done', legs: [{ x: p.from, y: p.to, kind: 'known', vec: r }], sum: r };
            if (!p.sym && typeof nbAdd === 'function') nbAdd(p.from, p.to, r);
          }
        }
        p.shown = true; p.tshown = true; completePart(p);
        if ('review' in G && !G.complete) G.review = done;
        rerender(); return true;
      }
      if (typeof curStage === 'function' && typeof reveal === 'function') {
        var s = curStage(); if (!s || s.t === 'sort') return false;
        if (s === partStep.last) {
          if (++partStep.rep > 3) return false;
          var dr = buttons(/^draw\b/i)[0]; if (dr) { click(dr); return true; }
        } else { partStep.last = s; partStep.rep = 0; }
        reveal(s); return true;
      }
      if (typeof completePart === 'function' && G.steps && typeof G.cur === 'number' && G.cur < G.steps.length && ID === 'emath-apps/matrices') {
        var st = G.steps[G.cur]; if (st && st.st) st.st.shown = true;
        completePart(); return true;
      }
    } catch (e) { console.warn('owner partStep', e); }
    return false;
  }
  /* apps whose practice "Show answer" button only appears after two wrong tries,
     handled by one delegated data-act listener: press a hidden copy of it */
  function sig() { return document.body.innerHTML.length + '|' + txt(document.body).length; }
  function ghostShow() {
    if (!document.querySelector('[data-act]')) return false;
    if (buttons(/^(next question|try another|new question)\b/i).some(function (x) { return x.closest('.finish, .done, .complete, [class*="finish"], [class*="done"]'); })) return false;
    var before = sig();
    var g = document.createElement('button'); g.type = 'button'; g.dataset.act = 'show'; g.hidden = true; g.className = 'ownerGhost';
    (document.querySelector('.step.cur, .step.now, .step.active, #steps, main') || document.body).appendChild(g);
    try { g.click(); } catch (e) { console.warn('owner ghostShow', e); }
    if (g.isConnected) g.remove();
    return sig() !== before;
  }
  /* apps that only offer Show solution after wrong tries: make wrong tries
     (empty boxes get 0) so the app's own Show button appears */
  var provoked = typeof WeakMap === 'function' ? new WeakMap() : null;
  var REVEAL2 = /^(show (solution|answer|me|full|worked|working)|reveal|solution\b)/i;
  function provoke() {
    if (!provoked) return false;
    var ck = buttons(/^(check|submit|mark)\b/i).filter(function (b) { return !b.closest('#tbar, #tBar, .tbar, header, nav'); })[0];
    if (!ck) return false;
    var n = provoked.get(ck) || 0;
    if (n >= 3) return false;
    provoked.set(ck, n + 1);
    var box = ck.closest('.step, .card, .panel, section, article, form') || document.body;
    Array.prototype.forEach.call(box.querySelectorAll('input[type=text], input:not([type]), input[inputmode]'), function (inp) {
      if (vis(inp) && !inp.disabled && !inp.readOnly && !inp.value) {
        inp.value = '0';
        inp.dispatchEvent(new Event('input', { bubbles: true }));
        inp.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
    click(ck);
    return true;
  }
  function notChoice(x) {
    if (x.closest('#tabs, #levels, .lvl, .modes, nav, header, .tabs, .tabrow, .seg, .keys, .pad, .mtools, .tray')) return true;
    if (x.dataset && (x.dataset.l || x.dataset.lvl || x.dataset.level || x.dataset.tab || x.dataset.mode)) return true;
    return /^(easy|medium|hard|explore|practi[sc]e|new question|next question|hint|check)\b/i.test(txt(x));
  }
  function pickChoice() {
    var c = all(CHOICES + ', .choice').filter(function (x) {
      return vis(x) && !x.disabled && !inBar(x) && !tried.has(x) && x.getAttribute('aria-pressed') !== 'true' && !notChoice(x) && !/\b(ok|right|correct|wrong|bad|no|sel|picked|chosen)\b/.test(x.className);
    });
    if (c.length) { tried.add(c[0]); click(c[0]); var chk = buttons(/^check\b/i)[0]; if (chk) click(chk); return true; }
    return false;
  }
  var lastLabel = '';
  async function solveAll(stopWhen) {
    var n = 0, idle = 0, seen = {};
    while (n < 80 && idle < 3) {
      if (stopWhen && stopWhen()) break;
      lastLabel = '';
      if (revealOnce()) {
        n++; idle = 0;
        // a worked-example player that loops back to its start: stop
        if (lastLabel && (seen[lastLabel] = (seen[lastLabel] || 0) + 1) > 8) break;
        await sleep(120);
      }
      else { idle++; await sleep(150); }
    }
    return n;
  }

  /* clicking a locked step or part: reveal until it unlocks, then open it */
  function lockedTarget(el) {
    var t = el.closest('.locked, [class*="locked"], [aria-disabled="true"]');
    return t && !inBar(t) ? t : null;
  }
  document.addEventListener('click', function (e) {
    if (!e.isTrusted) return;
    var t = lockedTarget(e.target); if (!t) return;
    e.preventDefault(); e.stopPropagation();
    toast('Owner mode: revealing the steps before this one…');
    solveAll(function () { return !t.isConnected || !lockedTarget(t); }).then(function () {
      if (t.isConnected && !lockedTarget(t)) t.click();
      toast('Unlocked');
    });
  }, true);

  /* ---------- Test yourself: new example ---------- */
  function testState() {
    try { if (typeof TEST !== 'undefined' && TEST && typeof TEST === 'object' && typeof TEST.i === 'number') return TEST; } catch (e) {}
    return null;
  }
  function inTest() {
    if (testState()) return true;
    return all('#tbar, #tBar, .tbar, #testBar, .testBar, #tybar, #tyBar').some(function (b) { return vis(b); }) || buttons(/^(quit test|submit test)/i).length > 0;
  }
  function newExample() {
    // apps whose test lives inside their own scope expose a hook for this
    var hooks = ['__ownerReroll', '__ownerRerollRC', '__ownerRerollPG'];
    for (var h = 0; h < hooks.length; h++) {
      if (typeof window[hooks[h]] === 'function') { try { if (window[hooks[h]]()) return true; } catch (e) { console.warn('owner reroll', e); } }
    }
    var T = testState();
    if (!T || typeof tGo !== 'function' || !T.slots) return false;
    var plan = (typeof TPLAN !== 'undefined' && TPLAN) || T.plan || (T.def && T.def.plan) || [];
    if (plan.length < 2) return false;
    var i = T.i, other = i === 0 ? 1 : 0;
    try {
      tGo(other);
      if (testState() !== T || T.i !== other) return false;
      var old = T.slots[i]; if (old && old.host && old.host.remove) old.host.remove();
      T.slots[i] = undefined;
      if (T.rows) T.rows[i] = undefined;
      tGo(i);
      return testState() === T && T.i === i;
    } catch (e) { console.warn('owner newExample', e); return false; }
  }

  /* ---------- question types overview ---------- */
  function qs(sel) { return sel ? Array.prototype.filter.call(document.querySelectorAll(sel), function (el) { return vis(el) && !inBar(el); }) : []; }
  function label(el) {
    var b = el.querySelector('b, .ll, .tt b'); var s = txt(b || el);
    return s.replace(/▾/g, '').slice(0, 60);
  }
  function levelButtons() {
    var seen = {}, out = [];
    qs(C.levels).forEach(function (b) {
      var k = txt(b); if (!/^(easy|medium|hard|proper|factorise first|improper)/i.test(k) || seen[k.toLowerCase()]) return;
      seen[k.toLowerCase()] = 1; out.push(b);
    });
    return out;
  }
  function snapshot() {
    var q = qs(C.q)[0];
    // the question card's own heading (e.g. "Solve 3x − 2 = 7"), shown above its text
    var title = qs(C.title || '#qTitle, #paper > h2, section.paper > h2, #qcard > h2, #qcard h2')[0];
    if (title && q && (title.contains(q) || q.contains(title))) title = null;
    if (q && !txt(q) && title) q = null;
    if (!q && !title) return null;
    var tag = qs(C.tag)[0];
    var clean = function (el) {
      var c = el.cloneNode(true);
      c.querySelectorAll('input, button, textarea, select, .minp, .mbox').forEach(function (x) { x.remove(); });
      return c.innerHTML;
    };
    var html = (title ? '<div class="qtt">' + clean(title) + '</div>' : '') + (q ? clean(q) : '');
    if (html.length > 1600) html = html.slice(0, 1600);
    var body = (title ? txt(title) + ' ' : '') + (q ? txt(q) : '');
    var sig = (txt(tag || q || title) + ' ' + body).replace(/[−+\-±×÷=]/g, ' ').replace(/\d+(\.\d+)?/g, '#').replace(/\b[a-zA-Z]\b/g, 'v').replace(/\s+/g, ' ').slice(0, 70);
    return { html: html, tag: tag ? txt(tag) : '', sig: sig, text: body.slice(0, 140) };
  }
  async function newQuestion() {
    var b = buttons(NEWQ)[0]; if (b) { click(b); await sleep(90); return true; }
    // no New question button: pressing the current level again makes a new one
    var lv = levelButtons().filter(function (x) { return x.getAttribute('aria-pressed') === 'true' || /\b(on|active|sel|selected|cur)\b/.test(x.className); })[0];
    if (lv) { click(lv); await sleep(90); return true; }
    return false;
  }
  var SCAN = null;
  async function scan(samples, onProgress) {
    var out = [], tabs = C.tabs ? qs(C.tabs) : [];
    var tabList = tabs.length ? tabs.map(function (t) { return { el: t, name: label(t) }; }) : [{ el: null, name: 'Questions' }];
    for (var ti = 0; ti < tabList.length; ti++) {
      var T = tabList[ti];
      if (T.el) { if (!T.el.isConnected) { var again = qs(C.tabs)[ti]; if (again) T.el = again; } click(T.el); await sleep(160); }
      var levels = levelButtons();
      var lvList = levels.length ? levels.map(function (b) { return txt(b); }) : [''];
      var tabOut = { name: T.name, index: ti, levels: [] };
      for (var li = 0; li < lvList.length; li++) {
        if (lvList[li]) { var lb = levelButtons().filter(function (b) { return txt(b) === lvList[li]; })[0]; if (lb) { click(lb); await sleep(140); } }
        var types = {}, order = [];
        for (var k = 0; k < samples; k++) {
          if (k) await newQuestion();
          var s = snapshot(); if (!s) continue;
          var key = s.sig;
          if (!types[key]) { types[key] = { snap: s, count: 0 }; order.push(key); }
          types[key].count++;
          onProgress && onProgress(T.name, lvList[li]);
        }
        tabOut.levels.push({ name: lvList[li], types: order.map(function (key) { return types[key]; }) });
      }
      out.push(tabOut);
    }
    return out;
  }
  async function goTo(ti, level, sig) {
    var tabs = C.tabs ? qs(C.tabs) : [];
    if (tabs[ti]) { click(tabs[ti]); await sleep(160); }
    if (level) { var lb = levelButtons().filter(function (b) { return txt(b) === level; })[0]; if (lb) { click(lb); await sleep(140); } }
    for (var k = 0; k < 40; k++) {
      var s = snapshot(); if (s && s.sig === sig) return true;
      if (!(await newQuestion())) return false;
    }
    return false;
  }

  /* ---------- UI ---------- */
  var css = document.createElement('style');
  css.textContent = '\
#ownerBar{position:fixed;right:12px;bottom:12px;z-index:2147483000;font:600 13px/1.3 "Atkinson Hyperlegible","Segoe UI",system-ui,sans-serif;color:#1b2440;background:#fff;border:1.5px solid #f0b429;border-radius:14px;box-shadow:0 8px 28px rgba(20,30,60,.22);padding:8px;display:flex;flex-direction:column;gap:6px;max-width:250px}\
#ownerBar .oh{display:flex;align-items:center;gap:6px;justify-content:space-between}\
#ownerBar .ob{background:#fff4d6;color:#7a4b00;border-radius:999px;padding:2px 9px;font-size:12px;font-weight:800;letter-spacing:.02em}\
#ownerBar button{font:inherit;border:1px solid #dde3ef;background:#fff;color:#1b2440;border-radius:9px;padding:6px 9px;cursor:pointer;text-align:left}\
#ownerBar button:hover{background:#eef2fb}\
#ownerBar button.min{border:0;padding:2px 6px;background:none;font-size:15px;line-height:1}\
#ownerBar .ogrid{display:grid;gap:5px}\
#ownerBar.mini .ogrid{display:none}\
#ownerBar .tonly{display:none}\
#ownerBar.testing .tonly{display:block}\
#ownerPanel{position:fixed;inset:4vh 4vw;z-index:2147483001;background:#fff;color:#1b2440;border-radius:16px;box-shadow:0 20px 60px rgba(20,30,60,.35);display:flex;flex-direction:column;font:15px/1.5 "Atkinson Hyperlegible","Segoe UI",system-ui,sans-serif}\
#ownerPanel header{display:flex;align-items:center;gap:10px;padding:14px 18px;border-bottom:1px solid #dde3ef;flex-wrap:wrap}\
#ownerPanel header h2{margin:0;font:800 1.2rem "Bricolage Grotesque","Segoe UI",sans-serif;margin-right:auto}\
#ownerPanel header button,#ownerPanel .go{font:inherit;font-weight:700;border:1px solid #dde3ef;background:#fff;border-radius:999px;padding:5px 12px;cursor:pointer}\
#ownerPanel .go{font-size:.8rem;padding:3px 10px;background:#6b3fd4;color:#fff;border-color:#6b3fd4}\
#ownerPanel .body{overflow:auto;padding:12px 18px 24px}\
#ownerPanel .tabh{font:800 1.05rem "Bricolage Grotesque","Segoe UI",sans-serif;margin:18px 0 6px;padding-bottom:4px;border-bottom:2px solid #e5ecfd}\
#ownerPanel .lvh{font-weight:800;font-size:.85rem;color:#5b6684;margin:10px 0 6px;text-transform:uppercase;letter-spacing:.05em}\
#ownerPanel .cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:10px}\
#ownerPanel .qc{border:1px solid #dde3ef;border-radius:12px;padding:10px 12px;background:#f9fbff;display:flex;flex-direction:column;gap:6px}\
#ownerPanel .qc .tg{font-size:.75rem;font-weight:800;color:#6b3fd4}\
#ownerPanel .qc .qb{font-size:.92rem;max-height:260px;overflow:auto;line-height:1.6}\
#ownerPanel .qc .qb .qfig svg,#ownerPanel .qc .qb > svg{max-width:100%;height:auto}\
#ownerPanel .qc .ft{display:flex;justify-content:space-between;align-items:center;font-size:.75rem;color:#5b6684}\
#ownerPanel .note{color:#5b6684;font:400 .9rem/1.5 "Atkinson Hyperlegible","Segoe UI",system-ui,sans-serif;margin:4px 0;background:none;border:0;padding:0}\
#ownerPanel .qc .qtt{font-weight:800;margin-bottom:2px}\
#ownerToast{position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:2147483002;background:#1b2440;color:#fff;padding:8px 16px;border-radius:999px;font:700 13px "Atkinson Hyperlegible",system-ui,sans-serif}\
@media print{#ownerBar,#ownerPanel,#ownerToast{display:none!important}}';
  document.head.appendChild(css);

  function toast(m) {
    var t = document.getElementById('ownerToast');
    if (!t) { t = document.createElement('div'); t.id = 'ownerToast'; document.body.appendChild(t); }
    t.textContent = m; t.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(function () { t.hidden = true; }, 2200);
  }

  function build() {
    var bar = document.createElement('div'); bar.id = 'ownerBar';
    if (localStorage.getItem('mathhub.ownerMini') === '1') bar.classList.add('mini');
    bar.innerHTML = '<div class="oh"><span class="ob">★ OWNER MODE</span><button class="min" data-o="mini" title="Hide or show the owner tools" aria-label="Hide or show the owner tools">▾</button></div>' +
      '<div class="ogrid">' +
      '<button data-o="step">⏭ Reveal next step</button>' +
      '<button data-o="solve">⏩ Solve whole question</button>' +
      '<button data-o="types">▦ Question types overview</button>' +
      '<button class="tonly" data-o="swap">🔄 New example for this test question</button>' +
      '</div>';
    document.body.appendChild(bar);
    bar.addEventListener('click', async function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var o = b.dataset.o;
      if (o === 'mini') { bar.classList.toggle('mini'); localStorage.setItem('mathhub.ownerMini', bar.classList.contains('mini') ? '1' : '0'); }
      else if (o === 'step') { if (!revealOnce()) toast('Nothing left to reveal here'); }
      else if (o === 'solve') { toast('Solving…'); var n = await solveAll(); toast(n ? 'Solved. Click any part or step to revisit it.' : 'Nothing left to reveal here'); }
      else if (o === 'swap') { toast(newExample() ? 'New example loaded' : 'Could not swap this question. Use the question picker or restart the test.'); }
      else if (o === 'types') openTypes();
    });
    setInterval(function () { bar.classList.toggle('testing', inTest()); }, 600);
  }

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  async function openTypes() {
    if (inTest()) { toast('Quit the test first to see the overview'); return; }
    var p = document.getElementById('ownerPanel');
    if (p) p.remove();
    p = document.createElement('div'); p.id = 'ownerPanel'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Question types overview');
    p.innerHTML = '<header><h2>Question types · ' + esc(document.title) + '</h2><button data-p="rescan">↻ New examples</button><button data-p="close">✕ Close</button></header><div class="body"><p class="note">Building examples from every tab and level…</p></div>';
    document.body.appendChild(p);
    var body = p.querySelector('.body');
    p.addEventListener('click', async function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.p === 'close') p.remove();
      else if (b.dataset.p === 'rescan') { SCAN = null; p.remove(); openTypes(); }
      else if (b.dataset.go) {
        var g = b.dataset.go.split('|'); p.remove();
        toast('Opening that question type…');
        var ok = await goTo(+g[0], g[1], decodeURIComponent(g[2]));
        toast(ok ? 'Here it is' : 'Opened the tab. Press New question for another example.');
        scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
    if (!SCAN) {
      var count = 0;
      try { SCAN = await scan(6, function (t, l) { count++; body.querySelector('.note').textContent = 'Building examples… ' + t + (l ? ' · ' + l : '') + ' (' + count + ')'; }); }
      catch (e) { body.innerHTML = '<p class="note">Could not build the overview: ' + esc(e.message || e) + '</p>'; return; }
    }
    var total = 0;
    body.innerHTML = '<p class="note">Each card is one kind of question, found by generating 6 examples per tab and level. “Open” takes the app to that kind of question.</p>' +
      SCAN.map(function (T) {
        return '<div class="tabh">' + esc(T.name) + '</div>' + T.levels.map(function (L) {
          return (L.name ? '<div class="lvh">' + esc(L.name) + ' · ' + L.types.length + ' type' + (L.types.length === 1 ? '' : 's') + '</div>' : '') +
            '<div class="cards">' + L.types.map(function (ty) {
              total++;
              var sig = ty.snap.sig;
              return '<div class="qc">' + (ty.snap.tag ? '<div class="tg">' + esc(ty.snap.tag) + '</div>' : '') + '<div class="qb">' + ty.snap.html + '</div>' +
                '<div class="ft"><span>seen ' + ty.count + ' of 6</span><button class="go" data-go="' + T.index + '|' + esc(L.name) + '|' + encodeURIComponent(sig) + '">Open</button></div></div>';
            }).join('') + '</div>';
        }).join('');
      }).join('');
    if (!total) body.innerHTML = '<p class="note">No questions found to sample in this app.</p>';
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
  window.OwnerMode = { revealOnce: revealOnce, solveAll: solveAll, newExample: newExample, scan: scan };
})();
