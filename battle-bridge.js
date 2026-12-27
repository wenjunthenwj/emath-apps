/* =====================================================================
   MATH BATTLES BRIDGE
   Lets the Math Battles games open the real apps inside a battle.
   progress.js loads this file, first thing, only when the address has ?mb=1.
   The same file sits in emath-apps/ and amath-apps/: change one, copy it to the other.

   Address:  ../<app folder>/?mb=1&seed=123&tab=Pie chart&mode=medium&lock=5-10-15-20
     tab    words on the app's tab ("Word problems#2" = the second tab that matches);
            two tabs one after the other are joined with ">" ("Part 2>Tangents")
     mode   easy / medium / hard, or the words on the app's own level button
     lock   seconds to wait after the 1st, 2nd, 3rd... wrong answer on a question

   In a battle it
     - gives every player the same random question (shared seed)
     - never touches the student's saved progress (storage is kept in memory)
     - hides the menus and every "New question", "Hint" and "Show solution" button:
       students battle on a topic they already know, so battles give no help
     - locks the app for a few seconds after each wrong answer
     - tells the game: progress (steps done), wrong, out (no tries left) and done

   Most apps need nothing here: tabs, levels, .step cards and a .finish box are found
   by themselves. An app that works differently gets an entry in CFG below.
   ===================================================================== */
(function () {
  'use strict';
  var Q = new URLSearchParams(location.search);
  if (Q.get('mb') !== '1' || window.__mbBridge) return;
  window.__mbBridge = true;
  var APP = (location.pathname.match(/\/([^\/]+)\/(?:index\.html)?$/) || [, ''])[1];
  var SEED = (parseInt(Q.get('seed'), 10) || 1) >>> 0;
  var GUARD = true; /*@@TEST@@*/

  /* ---------- 1. the same random numbers for everyone ---------- */
  var a = SEED;
  function reseed(n) { a = (SEED + n * 104729) >>> 0; }
  Math.random = function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  function pickIndex(n, salt) { var x = Math.imul((SEED ^ salt) + 0x9E3779B9 | 0, 0x85EBCA6B); x ^= x >>> 13; x = Math.imul(x, 0xC2B2AE35); x ^= x >>> 16; return (x >>> 0) % n; }

  /* ---------- 2. storage in memory only ---------- */
  function memStore() {
    var mem = {};
    return {
      getItem: function (k) { k = String(k); return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null; },
      setItem: function (k, v) { mem[String(k)] = String(v); }, removeItem: function (k) { delete mem[String(k)]; },
      clear: function () { mem = {}; }, key: function (i) { return Object.keys(mem)[i] || null; },
      get length() { return Object.keys(mem).length; }
    };
  }
  ['localStorage', 'sessionStorage'].forEach(function (n) { try { Object.defineProperty(window, n, { value: memStore(), configurable: true }); } catch (e) {} });

  /* ---------- helpers ---------- */
  function G(expr) { try { return (0, eval)(expr); } catch (e) { return undefined; } }   // reads an app's own variables
  function roots() { var out = [document]; document.querySelectorAll('*').forEach(function (e) { if (e.shadowRoot) out.push(e.shadowRoot); }); return out; }
  var ROOTS = [document];
  function all(sel) { var out = []; ROOTS.forEach(function (r) { out.push.apply(out, r.querySelectorAll(sel)); }); return out; }
  function vis(e) { return e.getClientRects().length > 0; }
  function txt(e) { return (e.textContent || '').replace(/\s+/g, ' ').trim(); }
  function norm(s) { return String(s).toLowerCase().replace(/[^a-z0-9%]+/g, ''); }
  function post(m) { m.mb = true; try { parent.postMessage(m, '*'); } catch (e) {} }
  function sum(l) { return l.reduce(function (x, y) { return x + y; }, 0); }

  /* ---------- 3. apps that need their own settings ----------
     open(tab, mode)  opens the section and level (instead of finding the tabs)
     prog()           { done, total, fin, out } or null (instead of counting .step cards) */
  var DRILL = null, PROOF = null, SOLVED = false;
  window.__drillHook = function (f) { DRILL = f; };
  window.__proofHook = function (f) { PROOF = f; };
  function parts(S) {   // apps with S.Q.parts[].stages[]
    if (!S || !S.Q || !S.Q.parts) return null;
    var n = S.Q.parts.map(function (p) { return p.stages.length; });
    return { done: S.done ? sum(n) : sum(n.slice(0, S.pi)) + S.si, total: sum(n), fin: !!S.done };
  }
  function flat(i, list, fin) { if (!list) return null; return { done: fin ? list.length : Math.min(i, list.length), total: list.length, fin: !!fin }; }
  var circle = {
    css: '#rule{display:none!important}',   // the theorem's rule opens by itself after a wrong answer
    open: function (tab, mode) {
      if (/proof/i.test(tab)) press('#tabProof'); else { press('#tabDrill'); press('#mMixed'); }
      press({ easy: '#dEasy', medium: '#dMed', hard: '#dHard' }[mode]);
      var k = document.getElementById('pK0'), box = k && k.closest('.eyebrow'); if (box) hide(box);   // the Question type buttons
      var d = document.getElementById('tabDrill'); if (d) hide(d.parentElement);
    },
    prog: function () {
      if (/proof/i.test(Q.get('tab') || '')) {
        var p = PROOF && PROOF(); if (!p || !p.pr) return null;
        var t = (p.pr.sol || []).length || 1;
        return { done: p.proved ? t : Math.min(p.steps.length, t - 1), total: t, fin: !!p.proved && !p.shown, out: !!p.shown };
      }
      var d = DRILL && DRILL(); if (!d || !d.sc) return null;
      var need = d.sc.all ? d.sc.need : 1, f = d.sc.all ? d.found.length : 0, over = d.phase === 'done';
      var lost = d.sc.all ? f < need : d.mistakes >= 2;   // the app showed the answer itself
      return { done: over && !lost ? need : Math.min(f, need), total: need, fin: over && !lost, out: over && lost };
    }
  };
  var CFG = {
    'sets': { css: '.venn .ovf,.legend .l-ov{display:none!important}' },   // the answer region, shaded after a wrong answer
    'vectors': { css: '.prompt .fb.hint{display:none!important}' },   // hints that come by themselves after a wrong answer
    'circle-properties': circle,
    'plane-geometry': circle,
    'calculus': {
      open: function (tab, mode) {
        var p = tab.split('.'), l = { easy: 0, medium: 1, hard: 2 }[mode] || 0;
        window.CalcBattle.open(p[0], p[1], l);
      },
      prog: function () {
        var K = window.CalcBattle; if (K.isRC()) return RCstate();
        var T = K.cards().filter(function (x) { return !x.b.msg; }); if (!T.length) return null;
        return { done: sum(T.map(function (x) { return Math.min(x.i, x.b.steps.length); })), total: sum(T.map(function (x) { return x.b.steps.length; })), fin: K.over() };
      }
    },
    'trigonometry': {   // the Graphs tab lists its steps as rows; the other tabs have parts and steps of their own
      prog: function () {
        var rows = all('.srows .srow').filter(vis), now = all('.scard').filter(vis).length;
        if (!rows.length) {   // several parts: count parts; one part: "Step 2 of 5"; a proof: one long step
          var pt = all('section.part').filter(vis), n = all('.stepno').filter(vis)[0], m = n && /of\s*(\d+)/.exec(txt(n.parentElement));
          if (pt.length > 1) return { done: pt.filter(function (x) { return !/\b(active|locked)\b/.test(x.className); }).length, total: pt.length, fin: false };
          return m ? { done: +txt(n) - 1, total: +m[1], fin: false } : { done: 0, total: 1, fin: false };
        }
        return { done: rows.filter(function (r) { return r.classList.contains('ok'); }).length, total: rows.length + (now ? 1 : 0), fin: false };   // finished: the app calls KH.solved
      }
    },
    'binomial': { prog: function () { return parts(G('S')); } },
    'logarithms': { prog: function () { return parts(G('S')); } },
    'discriminant': { prog: function () { var S = G('S'); return S && S.q ? flat(S.si, S.q.stages, S.si >= S.q.stages.length) : null; } },
    'partial-fractions': { prog: function () { var S = G('S'); return S && S.steps && S.steps.length ? flat(S.si, S.steps.slice(0, -1), S.steps[S.si] === 'done') : null; } },
    'polynomials': { prog: function () { var S = G('S'); return S && S.q ? flat(S.si, S.q.stages, S.done) : null; } },
    'quadratic': { prog: function () { var S = G('ST'); return S && S.Q ? flat(S.si, S.Q.steps, S.done) : null; } },
    'surds': { prog: function () { var S = G('ST'); return S && S.Q ? flat(S.si, S.Q.steps, S.done) : null; } }
  };
  function RCstate() {   // Rates of change, inside Calculus
    var st = all('.step').filter(vis); if (!st.length) return null;
    var d = st.filter(function (s) { return s.classList.contains('done'); }).length;
    return { done: d, total: st.length, fin: d === st.length };
  }
  if (/\/amath-apps\//.test(location.pathname) && APP === 'coordinate-geometry')
    CFG[APP] = { prog: function () { var R = G('RUN'); return R && R.q ? flat(R.i, R.q.stages, R.i >= R.q.stages.length) : null; } };
  var C = CFG[APP] || {};

  /* ---------- 4. progress for ordinary apps ---------- */
  function stepProg() {
    var st = all('.step').filter(vis), has = function (c) { return st.filter(function (s) { return s.classList.contains(c); }).length; };
    var fin = all('.finish:not(.tfin),.finbox,.donecard').some(vis) && !has('now');
    if (!st.length && !fin && !SOLVED) return null;
    var d = has('done'), t = Math.max(st.length, 1);
    return { done: fin || SOLVED ? t : Math.min(d, t), total: t, fin: fin || SOLVED };
  }
  function prog() {
    var p = null; try { p = (C.prog || stepProg)(); } catch (e) {}
    if (SOLVED) { p = p || { done: 1, total: 1 }; p.fin = true; p.done = p.total; }
    return p;
  }

  /* ---------- 5. hide the menus and anything that skips or reveals ---------- */
  var REVEAL = /^[^a-z0-9]*(new question|next question|new problem|next diagram|another question|try another|try a new|change question|show (me|solution|answer|the answer|model|full|worked|working|whole|proof|all steps|the next step)|reveal|solution\b|hide solution|skip the steps|fill it in|reset my|cheat sheet|test yourself|give up|press them for me|guide me|(show |hide |get a |give me a |need a )?hints?\b|(show|hide) (the )?(hint|rule)|stay on one|mixed review|show$)/i;
  var MENU = '.nexts,header.top,header.topbar,header.site,#hubHome,.foot,footer,.credit,#overall,.overall,.modeblurb,#modeblurb,#blurb,[id=newQ],[id=newq],[id=newqtop],[id=newBtn],#reset,#testbtn,#tOpen,#csOpen,#cOpen,.qnav,.qstats,.gen-box,.cmode,.ksolved,.kx-b,.mapHead,#map,.solbar';
  var css = '[data-mbx]{display:none!important}' + MENU + '{display:none!important}body{padding-top:0!important}html,body{scroll-behavior:auto!important}';
  if (C.css) css += C.css;
  function addCss(r) { if (r.__mbCss) return; r.__mbCss = true; var s = document.createElement('style'); s.textContent = css; (r === document ? document.head : r).appendChild(s); }
  // help that is not a button: "Key ideas" notes, hints an app shows by itself after a wrong answer, and words about hints
  var HELPNOTE = /^(why this step|key ideas|key phrases|toa cah soh|how the balance)/i, HINTBOX = /^[^a-z0-9]*hint\b/i, HELPWORDS = /\bhint\b|the rule is open above|or show the answer/i;
  function noHelp() {
    all('summary').forEach(function (e) { if (HELPNOTE.test(txt(e))) hide(e.parentElement); });
    all('.hint,.thint,.testhint,.hintbox').forEach(function (e) { if (!e.matches('button') && HINTBOX.test(txt(e))) hide(e); });
    all('.fb,.msg,.note,.help,.status').forEach(function (box) {
      if (!HELPWORDS.test(box.textContent)) return;
      for (var w = document.createTreeWalker(box, 4), n; (n = w.nextNode());) if (HELPWORDS.test(n.nodeValue)) n.nodeValue = noHintWords(n.nodeValue);
    });
  }
  function noHintWords(t) {
    return t.replace(/read the hint under/i, 'Read the note under')
      .replace(/\s*The rule is open above\./g, '').replace(/,? or show the answer( and [^.]*)?/ig, '')
      .replace(/,? or (open|use|press|tap|try) (the |a )?hint\b/ig, '')
      .replace(/(^|[.!?]\s+)[^.!?]*\bhint\b(?! under)[^.!?]*([.!?]|$)/ig, '$1');
  }
  function sweep() {
    noHelp();
    all('button,[role=button],a.btn').forEach(function (b) {
      var x = REVEAL.test(txt(b)) || b.__mbMenu;
      if (x !== b.hasAttribute('data-mbx')) { if (x) b.setAttribute('data-mbx', ''); else b.removeAttribute('data-mbx'); }
    });
  }
  // the app draws its menus again from time to time: hide them by what they are, not once
  var MENUSEL = '';
  function menuSelectors(list) {
    list.forEach(function (b) {
      var box = b.closest('nav,[role=tablist],#tabs,.tabs,.tabbar,#levels,.levels,.lvls,.lvl,.modes,#modes,.seg,#types,.types,#lv');
      if (box && !box.querySelector('.step') && box !== document.body) hide(box);
      b.setAttribute('data-mbx', ''); b.__mbMenu = true;
    });
    // a "Level" label or an empty bar left beside the hidden buttons goes too
    all('[data-mbm]').forEach(function (m) {
      for (var bar = m.parentElement; bar && !bar.matches('body,main,.page,.app,#app,#stage'); bar = bar.parentElement) {
        var rest = Array.prototype.filter.call(bar.childNodes, function (n) { return !(n.nodeType === 1 && (n.matches('[data-mbm],[data-mbx],script,style') || n.hidden)); }).map(function (n) { return n.nodeType === 1 && (n.id || n.querySelector('input,svg,canvas,[id]')) ? 'keep' : n.textContent; }).join(' ').trim();
        if (!/^(level|levels|difficulty)?:?$/i.test(rest)) break;
        hide(bar);
      }
    });
  }
  css += '[data-mbm]{display:none!important}';
  function hide(e) { e.setAttribute('data-mbm', ''); e.style.setProperty('display', 'none', 'important'); }
  var BYPASS = false;
  function blocked(t) {
    if (!t || !t.closest) return false;
    if (t.closest('[data-mbm]')) return true;
    var b = t.closest('button,[role=button],a.btn,a[href]');
    if (!b) return false;
    if (b.matches('a[href]') && !/^#/.test(b.getAttribute('href') || '')) return true;
    return b.__mbMenu || REVEAL.test(txt(b));
  }
  document.addEventListener('click', function (e) {
    if (GUARD && !BYPASS && ready && blocked((e.composedPath && e.composedPath()[0]) || e.target)) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);

  /* ---------- 6. open the section and level ---------- */
  function press(x) { var b = typeof x === 'string' ? all(x)[0] : x; if (!b) return false; BYPASS = true; try { b.click(); } finally { BYPASS = false; } ROOTS = roots(); return true; }
  var TABS = 'button[aria-selected],[role=tab],#tabs button,button[data-tab],[data-task],[data-p][aria-pressed],[role=menuitem],[data-tabfam]';
  function tabButtons() { return all(TABS).filter(function (b) { return vis(b) && !/^\W*explore$/i.test(txt(b)) && !/^(part ?)?\((i|v|x|[a-h])+\)/i.test(txt(b)) && !b.closest('.tb-tabs,.step,.chips') && !b.matches('.chip'); }); }   // not part buttons (a), (ii), nor tool tabs inside a question
  function levelButtons() { return all('button').filter(function (b) { return vis(b) && (/^\W*(all|easy|medium|hard|explore)$/i.test(txt(b)) || b.matches('#levels button')) && !b.closest('.step'); }); }
  function openTab(name) {
    name.split('>').forEach(function (one) {
      var m = one.split('#'), n = +m[1] || 1, want = norm(m[0]);
      var hit = tabButtons().filter(function (b) { return norm(txt(b)).indexOf(want) >= 0; });
      if (!hit[n - 1]) console.error('Math Battles: no tab called "' + one + '" in ' + APP);
      press(hit[n - 1]);
    });
  }
  function openLevel(mode) {
    if (!mode) return;
    var b = levelButtons().filter(function (x) { return norm(txt(x)) === norm(mode) || x.dataset.l === mode; })[0];
    if (!b && mode !== 'all') console.error('Math Battles: no level called "' + mode + '" in ' + APP);
    press(b);
  }
  // Data analysis > Calculator: battles use the practice questions, not the fixed guided example
  function openPractice() { press('[data-cm="own"]'); }
  // some tabs have several question types, or a numbered list of questions: the seed picks one
  function openType() {
    var g = all('button[data-ty],button[data-sub][aria-pressed]').filter(vis);
    if (g.length > 1) press(g[pickIndex(g.length, 77)]);
    var n = all('button.qn').filter(vis);
    if (!n.length && all('.lv-all').some(vis)) { press('.lv-all'); n = all('button.qn').filter(vis); }
    if (n.length > 1) press(n[pickIndex(n.length, 99)]);
    return n.length > 0;
  }
  function freshQuestion() {   // drawn right after a reseed, so nothing that happened while loading can change it
    var b = all('button').filter(function (x) { return vis(x) && /^[^a-z]*new question\b/i.test(txt(x)); })[0];
    reseed(2); if (b) press(b);
  }

  /* ---------- 7. wrong answers lock the app for a while ---------- */
  var LOCKS = (Q.get('lock') || '5-10-15-20').split('-').map(Number).filter(function (n) { return n > 0; });
  var BADSEL = '.bad,.badc,.wrong,.fb.no' + (APP === 'calculus' ? ',.msg:not(.okm)' : '');
  // messages that only say a box is empty or can't be read are not wrong answers
  var NOTWRONG = /fill (in )?(every|all|each|the|both)|(could ?n[o']t|can'?t|cannot|unable to) (be )?read|is empty|empty box|use different|first\.?$|nothing (is )?selected|^(tap|click|drag|type|enter|choose|pick|select|fill|put|place|plot|draw|mark|write)\b/i;
  // touched: the student has typed, picked or moved something since the last check. Check on its own is not an answer
  var touched = false;
  var wrongs = 0, lockUntil = 0, act = null, cover = null, timer = null, shaken = [];
  function badList() { return all(BADSEL).filter(function (e) { return vis(e) && !(cover && cover.contains(e)) && !e.closest('.bmb'); }); }   // .bmb: a bar model that uses "bad" as a colour
  function keyOf(e) { return e.tagName + '|' + txt(e).slice(0, 120); }
  function count(l) { var o = {}; l.forEach(function (e) { var k = keyOf(e); o[k] = (o[k] || 0) + 1; }); return o; }
  function isMsg(e) { return /\b(fb|msg|note|feedback|err)\b/.test(e.getAttribute('class') || ''); }
  function onAct(e) {
    if (Date.now() < lockUntil) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (!ready) return;   // the bridge's own clicks while it opens the question
    if (e.type === 'keydown' && e.key !== 'Enter') { if (e.key !== 'Tab') touched = true; return; }
    if (e.type === 'beforeinput' || e.type === 'paste') { touched = true; return; }
    if (e.type !== 'click' && e.type !== 'keydown' && e.type !== 'pointerup' && e.type !== 'drop') return;
    if (act && Date.now() - act.at < 60) return;   // pointerup, then click: one action
    var t = (e.composedPath && e.composedPath()[0]) || e.target, b = t && t.closest && t.closest('button,[data-act]'), w = b ? txt(b) : '';
    if (/\b(hint|help|tip)\b/i.test(w) || (b && /hint/i.test(b.getAttribute('data-act') || ''))) { act = null; return; }
    var submit = e.type === 'keydown' || /^\W*(check|confirm|submit|draw|mark)\b/i.test(w);
    if (submit) { if (!touched) { act = null; return; } touched = false; }
    else if (!t || !t.closest || !t.closest('input,textarea,math-field,.mb,.mq')) touched = true;
    var l = badList();
    act = { at: Date.now(), els: l, keys: count(l), submit: submit };
  }
  ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'click', 'keydown', 'beforeinput', 'dragstart', 'drop', 'paste'].forEach(function (ev) { document.addEventListener(ev, onAct, true); });
  function spotWrong() {
    if (!act || Date.now() - act.at > 1500) return false;
    var l = badList(), now = count(l);
    var fresh = l.filter(function (e) { return now[keyOf(e)] > (act.keys[keyOf(e)] || 0) || (act.submit && isMsg(e) && act.els.indexOf(e) < 0); });
    if (fresh.concat(l.filter(isMsg)).some(function (e) { var t = txt(e); return isMsg(e) && t && (NOTWRONG.test(t) || NOTWRONG.test(t.replace(/^[^:]{0,40}:\s*/, ''))); })) return false;
    if (fresh.some(function (e) { return e.tagName !== 'INPUT' || e.value.trim(); })) return true;
    return act.submit && l.length > 0 && shaken.some(function (e) { return e.isConnected && vis(e); });
  }
  function lock(sec) {
    lockUntil = Date.now() + sec * 1000;
    if (!cover) {
      cover = document.createElement('div'); cover.id = 'mbLock';
      cover.setAttribute('style', 'position:fixed;inset:0;z-index:2147483647;display:flex;align-items:flex-start;justify-content:center;padding-top:18vh;background:rgba(255,255,255,.25);cursor:not-allowed;font:600 20px system-ui,sans-serif;color:#7a1f1f');
      document.body.appendChild(cover);
    }
    clearInterval(timer);
    var tick = function () {
      var left = Math.ceil((lockUntil - Date.now()) / 1000);
      if (left <= 0) { clearInterval(timer); cover.style.display = 'none'; return; }
      cover.style.display = 'flex';
      cover.innerHTML = '<div style="background:#fff;border:2px solid #e05848;border-radius:16px;padding:18px 26px;box-shadow:0 8px 30px rgba(0,0,0,.15);text-align:center;max-width:420px">\u2717 Wrong answer' + (wrongs > 1 ? ' (' + wrongs + ' so far)' : '') + '<div style="font-size:42px;margin:6px 0">' + left + 's</div><div style="font:500 15px system-ui,sans-serif;color:#555">Check your working while you wait.<br>Each wrong answer makes the wait longer.</div></div>';
    };
    tick(); timer = setInterval(tick, 250);
  }

  /* ---------- 8. report to the game ---------- */
  var ready = false, last = '', over = false;
  function report() {
    if (!ready || over) return;
    var p = prog(); if (!p) return;
    var k = p.done + '/' + p.total;
    if (k !== last) { last = k; post({ type: 'progress', done: p.done, total: p.total }); }
    if (p.fin) { over = true; post({ type: 'done' }); }
    else if (p.out) { over = true; post({ type: 'out' }); }
  }
  function changed(list) {
    ROOTS = roots(); ROOTS.forEach(function (r) { if (r !== document && !r.__mbCss) { addCss(r); watch(r); } });
    list.forEach(function (m) {
      if (m.type === 'attributes' && m.target.classList.contains('shake') && !/\bshake\b/.test(m.oldValue || '')) shaken.push(m.target);
      m.addedNodes && m.addedNodes.forEach(function (n) { if (n.nodeType === 1) { if (n.classList.contains('shake')) shaken.push(n); shaken.push.apply(shaken, n.querySelectorAll('.shake')); } });
    });
    report();
    if (!over && spotWrong()) { act = null; touched = false; wrongs++; if (LOCKS.length) lock(LOCKS[Math.min(wrongs, LOCKS.length) - 1]); post({ type: 'wrong', n: wrongs }); }
    shaken = []; sweep();   // after the wrong-answer check, which reads the app's own words
  }
  function watch(r) { new MutationObserver(changed).observe(r === document ? document.body : r, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden'], attributeOldValue: true }); }

  /* ---------- 9. start ---------- */
  var veil = document.createElement('style'); veil.textContent = 'body{opacity:0!important}';
  document.documentElement.appendChild(veil);
  function start() {
    ROOTS = roots();
    try {
      var tab = Q.get('tab') || '', mode = Q.get('mode') || '';
      reseed(1);
      if (C.open) { reseed(2); C.open(tab, mode); }
      else { if (tab) openTab(tab); openLevel(mode); openPractice(); if (!openType()) freshQuestion(); }
      ROOTS = roots();
      menuSelectors(tabButtons().concat(levelButtons(), all('button[data-ty],button[data-sub][aria-pressed],button.qn').filter(vis)));
    } catch (e) { console.error('Math Battles bridge', e); }
    if (window.KH && KH.solved) { var k0 = KH.solved; KH.solved = function () { SOLVED = true; setTimeout(report, 0); return k0.apply(this, arguments); }; }
    if (GUARD) ROOTS.forEach(addCss);
    ready = true;
    if (!GUARD) sweep = function () {};
    if (veil.parentNode) veil.remove();
    window.scrollTo(0, 0);
    ROOTS.forEach(watch); sweep();
    post({ type: 'ready' });
    report(); setInterval(report, 400);
  }
  function boot() { setTimeout(start, 60); }
  if (document.readyState === 'complete') boot(); else addEventListener('load', boot);
  setTimeout(function () { if (!ready && document.body) start(); }, 6000);   // a slow font or CDN must not hold the battle up
})();
