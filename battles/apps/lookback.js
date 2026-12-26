/* Look back: a finished step never takes its question away.
   Loaded by progress.js in every app (the same file is in emath-apps and amath-apps).

   Apps replace a finished step with a short answer line. The options, pictures and
   prompt of that step are then gone, although a later step may still talk about them
   ("Why is shape R not congruent to S?"). This script keeps a read-only copy of every
   step as the student last saw it, and puts a "Show this step again" button on the
   finished step. When the options were pictures, the copy starts open.

   How it works
   - E Math cards: .step.now is being answered, .step.done is finished.
   - A Math rows: .scard is being answered, .srow.ok is a finished step above it.
   - The copy is stored under question + part + step, so it survives moving between
     Test yourself questions. In a new question with the same words, a step that opens again loses its old copy.
   - The copy sits in a closed shadow root: the app's own code and owner.js cannot
     find or press the copied buttons.
   Nothing is added when the finished step still shows everything itself. */
(function () {
  'use strict';
  if (window.__hubLookBack) return; window.__hubLookBack = true;

  var APP = (location.pathname.match(/\/([^\/]+)\/(?:index\.html)?$/) || [])[1] || '';
  var CFG = {
    // keeps full copies of its own finished steps ("Look back" on each step)
    'graphs-of-functions': { off: true },
    // have their own "look back" on each finished step, without the options: the copy opens inside it
    'data-handling': { own: true }, 'percentage': { own: true },
    // shows its own "See it again" and "Solution" on each finished part
    'probability': { words: false },
    'prwc': { tools: '.kp, .where, .wk' },
    'vectors': { tools: '.kp' }
  }[APP] || {};
  if (CFG.off) return;

  var ANY = '.step', BODY = '.step-b, .body', TITLE = '.step-h h3, .step-h .st, .sh .sp, h3', ROWS = false;
  var QTEXT = CFG.q || '#qTitle, #paper > h2, #paper .big, section.paper > h2, #qcard h2, #qText, #qcard .qtext, .qtext, p.stem, .stem, .prompt, #qd';
  var PART = '.parts [aria-pressed="true"], .ptabs [aria-pressed="true"], .ptabs [aria-selected="true"]';
  // answer tools: not part of the question, so not copied
  var TOOLS = 'script, style, .isol, .solbox, .solution, .fb, .hint, .hintbox, .testhint, .phelp, .tools, .acts, .ctrls, .keys, .keypad, .kpad, .mkeys, .mbkeys, .mkbar, .akeys, .kpb, .kpl, .kit-keys, .mtools, .pad, .sr-top, [class*="keypad"], [data-fb], [data-hublook]' + (CFG.tools ? ', ' + CFG.tools : '');
  var CONTROL = /^(check|hint|show|reveal|clear|undo|redo|reset|submit|solution|hide|start again|skip|give up|new question|next|continue|back|done|←|→|⌫|💡|↺|⟲|\?)/i;
  var PIC = 'svg, canvas, img, table';

  var store = {}, order = [], now = null;

  function vis(e) { return !!(e && e.getClientRects().length); }
  function norm(s) { return String(s || '').replace(/[\s()\[\]√✓\u200b]+/g, ''); }
  function text(e) { return norm(e && e.textContent); }
  function big(e) { var r = e.getBoundingClientRect(); return r.width >= 40 && r.height >= 28; }
  function pics(root) { return [].filter.call(root.querySelectorAll(PIC), function (e) { return !(e.parentElement && e.parentElement.closest('svg')) && big(e); }); }
  function isTool(b) { return !!b.closest(TOOLS) || CONTROL.test((b.textContent || '').trim()) || !(b.textContent.trim() || b.querySelector(PIC)); }
  function options(root) { return [].filter.call(root.querySelectorAll('button, [role="button"], [role="radio"], [role="option"]'), function (b) { return vis(b) && !isTool(b); }); }

  // "Question 3 of 10" beside the numbered dots of a test
  function testNumber() {
    var d = [].filter.call(document.querySelectorAll('#tDots, .tdots, #tbar, #tBar, .tbar'), vis)[0], m = null;
    for (var i = 0; d && !m && i < 4 && d !== document.body; i++, d = d.parentElement) m = /question\s*(\d+)\s*(of|\/)\s*\d+/i.exec(d.textContent);
    return m ? 'T' + m[1] + ':' : 'P:';
  }
  function questionKey() {
    var t = [].filter.call(document.querySelectorAll(QTEXT), function (e) { return vis(e) && !e.closest(ANY); }).slice(0, 3).map(text).join('|');
    return testNumber() + t;
  }
  function partKey() { return [].filter.call(document.querySelectorAll(PART), vis).map(text).join('|'); }

  /* ---------- copying a step ---------- */
  function isLive(c) { return ROWS ? c.matches('.scard') && !c.querySelector('.review, .revtag, .revbox, .rtag') && !document.querySelector('.srow.cur') : c.matches('.step.now'); }
  function isDone(c) { return c.matches(ROWS ? '.srow.ok' : '.step.done'); }
  function titleOf(c) {
    if (!ROWS) return text(c.querySelector(TITLE));
    var h = c.matches('.scard') ? c.querySelector('h3') : c.querySelector('.stt'); if (!h) return '';
    var n = h.querySelector('.n'); return norm(h.textContent.replace(n ? n.textContent : '', '')).replace(/^\d+\./, '');
  }
  function copy(body, self) {   // self: keep the element's inside, with the element itself as the outer shell
    // an inert document, so that math boxes in the copy never start up
    var doc = document.implementation.createHTMLDocument(''), c = doc.importNode(body, true);
    var from = body.querySelectorAll('*'), to = c.querySelectorAll('*'), drop = [], i;
    for (i = 0; i < from.length; i++) {
      var a = from[i], b = to[i], tag = a.tagName.toLowerCase();
      if (a.matches(TOOLS) || (ROWS && tag === 'h3') || a.matches('h3 > .n')) { drop.push(b); continue; }
      if (tag === 'canvas') { try { var im = doc.createElement('img'); im.src = a.toDataURL(); im.setAttribute('style', 'width:' + a.clientWidth + 'px;max-width:100%'); im.alt = a.getAttribute('aria-label') || ''; b.replaceWith(im); } catch (e) {} continue; }
      if (tag === 'math-field' || tag === 'm-box' || tag === 'input' || tag === 'textarea') { var s = doc.createElement('span'); s.className = 'hl-box'; b.replaceWith(s); continue; }
      if (tag === 'button' && isTool(a)) { drop.push(b); continue; }
      if (!a.getClientRects().length && !a.closest('svg') && getComputedStyle(a).display === 'none') drop.push(b);
      if (a.scrollLeft) b.scrollLeft = 0;
    }
    drop.forEach(function (n) { n.remove(); });
    c.removeAttribute('hidden');
    // the same ancestors, as empty shells, so the app's own styles still match
    var chain = [], p = self ? body : body.parentElement;
    while (p && p !== document.documentElement) { chain.push([p.tagName.toLowerCase(), p.id, typeof p.className === 'string' ? p.className : '']); p = p.parentElement; }
    return { html: self ? c.innerHTML : c.outerHTML, chain: chain, text: norm(c.textContent), words: c.textContent.replace(/\s+/g, ' ').trim() };
  }
  function snap(card) {
    var body = ROWS ? card : card.querySelector(BODY); if (!body || !vis(body)) return null;
    return look(body, ROWS);
  }
  function look(body, self) {
    var op = options(body), s = copy(body, self);
    s.opts = op.map(text); s.optPics = op.filter(function (b) { return pics(b).length; }).length; s.pics = pics(body).length;
    return s;
  }
  function worth(s) { return s && (s.opts.length > 1 || s.pics > 0 || (!ROWS && CFG.words !== false && s.words.length > 24)); }

  /* ---------- the copy on screen ---------- */
  var looks = new WeakMap();   // the app's own styles, for the page and for each shadow root an app uses
  function styles(home) {
    var n = home.styleSheets.length + home.querySelectorAll('style').length * 100, L = looks.get(home);
    if (L && L.n === n) return L;
    var css = '', links = [];
    [].concat([].slice.call(home.styleSheets), [].slice.call(home.adoptedStyleSheets || [])).forEach(function (s) {
      try { [].forEach.call(s.cssRules, function (r) { if (!/^@(font-face|import)/.test(r.cssText)) css += r.cssText + '\n'; }); }
      catch (e) { if (s.href && !/fonts\.googleapis/.test(s.href)) links.push(s.href); }
    });
    L = { n: n, sheet: new CSSStyleSheet(), links: links }; L.sheet.replaceSync(css); looks.set(home, L); return L;
  }
  var UI = ':host{display:block;margin:2px 16px 14px;min-width:0;flex-basis:100%;grid-column:1/-1}' +
    '.hl-t{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;gap:7px;font:600 14.5px/1.3 var(--f-body,"Figtree","Segoe UI",system-ui,sans-serif);color:#0b5f8a;background:#eef6fb;border:1.5px solid #b9d9ea;border-radius:999px;padding:6px 14px}' +
    '.hl-t:hover{background:#dfeef7}.hl-t:focus-visible{outline:3px solid #f0b429;outline-offset:2px}.hl-t i{font-style:normal;font-size:11px}' +
    '.hl-c{margin-top:8px;border:1.5px dashed #b9d9ea;border-radius:12px;padding:12px;background:#fff;overflow-x:auto}.hl-c[hidden]{display:none}' +
    '.hl-s+.hl-s{border-top:1px solid #d8e4ee;margin-top:12px;padding-top:12px}.hl-s{pointer-events:none}.hl-s *{animation:none!important;transition:none!important}' +
    '.hl-shell{display:contents!important}.hl-box{display:inline-block;min-width:54px;height:1.7em;border:1.5px solid #9db4c8;border-radius:7px;vertical-align:middle;background:#f7fafc}' +
    '.hl-n{all:unset;display:block;margin:0 0 8px;font:600 12.5px/1.4 var(--f-body,"Figtree","Segoe UI",system-ui,sans-serif);color:#5b6b7b}' +
    '@media(max-width:560px){:host{margin:2px 6px 12px}.hl-c{padding:8px}}' +
    '@media print{.hl-t{display:none}}';
  var uiSheet = null;

  function build(ent, label, live) {
    var host = document.createElement('div'); host.setAttribute('data-hublook', '');
    host.__ent = ent; host.__n = ent.all.length; host.__live = !!live;
    var root = host.attachShadow({ mode: 'closed' });
    if (!uiSheet) { uiSheet = new CSSStyleSheet(); uiSheet.replaceSync(UI); }
    var b = document.createElement('button'); b.type = 'button'; b.className = 'hl-t';
    var box = document.createElement('div'); box.className = 'hl-c'; box.innerHTML = '<p class="hl-n">The step as it was before the last answer</p>';
    var filled = false;
    function paint() {
      if (ent.open && !filled) {
        filled = true; var home = host.getRootNode(), L = styles(home.styleSheets ? home : document); root.adoptedStyleSheets = [L.sheet, uiSheet];
        L.links.forEach(function (h) { var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = h; root.insertBefore(l, b); });
        ent.all.forEach(function (s) {
          var w = document.createElement('div'); w.className = 'hl-s'; w.setAttribute('inert', '');
          var at = w; s.chain.slice().reverse().forEach(function (c) { var e = document.createElement(c[0]); if (c[1]) e.id = c[1]; e.className = c[2] + ' hl-shell'; at.appendChild(e); at = e; });
          at.innerHTML = s.html; box.appendChild(w);
        });
      }
      box.hidden = !ent.open; b.setAttribute('aria-expanded', String(!!ent.open));
      b.innerHTML = '<i aria-hidden="true">' + (ent.open ? '▲' : '▼') + '</i>' + (live ? (ent.open ? 'Hide' : 'Show') + ' the earlier part of this step' : ROWS && !label ? (ent.open ? 'Hide' : 'Show') + ' the question and options' : ent.open ? 'Hide this step' : 'Show this step again');
    }
    root.adoptedStyleSheets = [uiSheet];
    root.appendChild(b); root.appendChild(box); paint();
    b.addEventListener('click', function () { ent.open = !ent.open; paint(); });
    // the card itself may be clickable
    ['click', 'pointerdown', 'mousedown', 'keydown'].forEach(function (n) { host.addEventListener(n, function (e) { e.stopPropagation(); }); });
    return host;
  }
  function rowEnd(card) { var n = card.nextElementSibling; return n && n.matches('.srev, .sbody') ? n : card; }   // a row's own "Look back" panel stays with it
  function hostOf(card) { var k = ROWS ? [card.nextElementSibling, rowEnd(card).nextElementSibling] : [].slice.call(card.children); return k.filter(function (x) { return x && x.hasAttribute('data-hublook'); })[0]; }
  function put(card, host) { if (ROWS) { if (rowEnd(card).nextElementSibling !== host) rowEnd(card).after(host); } else if (host !== card.lastElementChild) card.appendChild(host); }
  // a step of words only is worth a copy when it gave a number that is now nowhere in the question or on the finished step
  function saysTheSame(card, s) {
    function nums(t) { return t.match(/\d+(?:\.\d+)?/g) || []; }
    var here = nums(card.textContent); [].forEach.call(document.querySelectorAll(QTEXT), function (e) { here = here.concat(nums(e.textContent)); });
    return nums(s.words).every(function (n) { return here.indexOf(n) >= 0; });
  }
  function stillShown(card, s) {
    var t = text(card), n = pics(card).length;
    return n >= s.pics && s.opts.every(function (o) { return t.indexOf(o) >= 0; }) && (s.opts.length > 1 || s.pics > 0 || t.indexOf(s.text) >= 0 || saysTheSame(card, s));
  }

  /* ---------- for apps with their own kind of step ----------
     Before a step's card is replaced:  html = HubLookBack.save(card)
     Put that html (a small placeholder, or '' when there is nothing worth keeping) in the
     working. It is filled in by itself; inside a shadow root call HubLookBack.fill(root). */
  var kept = {}, keptN = 0;
  window.HubLookBack = {
    save: function (el) {
      try {
        var s = look(el, true); if (!(s.opts.length > 1 || s.pics > 0)) return '';
        kept[++keptN] = { all: [s], open: s.optPics > 0 }; delete kept[keptN - 400];
        return '<div data-hubkeep="' + keptN + '"></div>';
      } catch (e) { console.warn('look back', e); return ''; }
    },
    fill: fill
  };
  function fill(root) {
    [].forEach.call((root || document).querySelectorAll('[data-hubkeep]:empty'), function (p) { var e = kept[p.dataset.hubkeep]; if (e) p.appendChild(build(e, true)); });
  }

  /* ---------- watching the page ---------- */
  function scan() {
    ROWS = !document.querySelector('.step.now, .step.done') && !!document.querySelector('.scard');
    ANY = ROWS ? '.scard, .srow' : '.step';
    var cards = [].filter.call(document.querySelectorAll(ANY), function (c) { return !(c.parentElement && c.parentElement.closest(ANY)) && (!ROWS || vis(c)); });
    if (!cards.length) return;
    var num = testNumber(), qk = questionKey(), pk = partKey(), q = store[qk];
    var keys = cards.map(function (c, i) {
      var g = c.closest('.pgrp');   // Problems in real-world contexts: steps sit in part groups that open and close
      return pk + '#' + (g ? g.dataset.pi + '.' + c.dataset.ix : i) + '#' + titleOf(c);
    });
    // some apps change the question's heading as the steps go by: the step that was open is now finished, so it is still the same question
    // (and some change a step's own title once it is finished)
    if (now && now.pk === pk && now.num === num && now.n === cards.length && now.i >= 0 && isDone(cards[now.i]) && (!q || q === now.q)) {
      if (!q) { q = store[qk] = now.q; order.push(qk); }
      if (keys[now.i] !== now.key && q[now.key]) q[keys[now.i]] = q[now.key];
    }
    // a step that was finished is open or locked again: this is a new question with the same words (or none), so its old copy goes.
    // Only that step's copy: the steps already finished in the new question keep theirs
    if (q) cards.forEach(function (c, i) { var e = q[keys[i]]; if (e && e.done && (isLive(c) || c.matches('.step.locked, .srow.todo'))) delete q[keys[i]]; });
    if (!q) {
      q = store[qk] = {}; order.push(qk);
      if (order.length > 60) { var old = order.shift(); if (order.indexOf(old) < 0 && old !== qk) delete store[old]; }
    }
    var li = cards.findIndex(function (c) { return isLive(c); });
    now = { num: num, pk: pk, n: cards.length, i: li, key: keys[li], q: q };
    cards.forEach(function (c, i) {
      if (!vis(c)) return;
      var e = q[keys[i]];
      if (isLive(c)) {
        var s = snap(c); if (!s) return;
        if (!e) e = q[keys[i]] = { past: [], last: null, all: [], open: false, done: false };
        var o = e.last;
        if (o && o.opts.length > 1) {
          var kept = s.opts.filter(function (x) { return o.opts.indexOf(x) >= 0; }).length;
          if (!kept && s.text !== o.text) e.past.push(o);                                  // the step moved on to its next question
          else if (kept && kept === s.opts.length && s.opts.length < o.opts.length) return; // some options used up: keep the full set
        }
        e.last = s; e.all = e.past.filter(worth); show(c, e);
      } else if (isDone(c) && e) {
        e.done = true; e.all = e.past.concat(e.last || []).filter(worth); show(c, e);
      }
    });
  }
  function show(card, e) {
    if (ROWS && card.matches('.scard')) return;
    var h = hostOf(card);
    var need = e.all.filter(function (s) { return !stillShown(card, s); }).length;
    var live = isLive(card), own = CFG.own && card.matches('.back') && !e.all.some(function (s) { return s.optPics; });
    if (own) { need = need && card.matches('.open'); e.open = true; }
    if (h && h.__ent === e && h.__n === e.all.length && h.__live === live && need) { put(card, h); return; }
    if (h) h.remove();
    if (!need) return;
    if (!e.seen && e.all.some(function (s) { return s.optPics; })) e.open = true;
    e.seen = true; put(card, build(e, false, live));
  }

  var timer = 0, last = 0;
  function run() { timer = 0; last = Date.now(); try { fill(); scan(); } catch (e) { console.warn('look back', e); } }
  // the app redrew its steps and our buttons went with them (our own removals take out only the button itself)
  function lost(m) {
    var out = [].slice.call(m.removedNodes).filter(function (n) { return n.nodeType === 1; }), own = out.filter(function (n) { return n.hasAttribute('data-hublook'); });
    return out.length > own.length && (own.length > 0 || out.some(function (n) { return n.querySelector('[data-hublook]'); }));
  }
  function queue(now) {
    var gap = Date.now() - last;
    if (now && timer) { clearTimeout(timer); timer = 0; }
    if (timer) return;
    if (now || gap > 120) run();   // at once, before the page is painted, so that a redrawn step never flickers
    timer = setTimeout(run, Math.max(40, 120 - gap));
  }
  function start() {
    new MutationObserver(function (ms) {
      if (ms.every(function (m) { return [].concat([].slice.call(m.addedNodes), [].slice.call(m.removedNodes)).every(function (n) { return n.nodeType === 1 && n.hasAttribute('data-hublook'); }) && m.type === 'childList'; })) return;
      queue(ms.some(lost));
    }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'hidden', 'aria-pressed', 'disabled'] });
    // the last look before a press changes the page
    ['click', 'keydown', 'pointerdown', 'pointerup'].forEach(function (n) {
      document.addEventListener(n, function (e) { if (timer && (n !== 'keydown' || e.key === 'Enter' || e.key === ' ')) { clearTimeout(timer); run(); } }, true);
    });
    queue();
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
