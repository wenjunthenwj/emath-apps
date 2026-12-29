/* Confetti: a silent half-second burst when a student solves a question.
   Loaded by progress.js in every app (the same file is in emath-apps and amath-apps: change one, copy it to the other).

   When it plays
   - the app's "Question complete" box (BOX below) comes up, in Practice or in Test yourself
   - an A Math app calls KH.solved(...)
   - an app without either calls  window.HubConfetti && HubConfetti.solved();
   It plays only when the student's own answer finished the question: not after Show solution,
   and not when going back to a question that was already done.
   It never uses Math.random, because Math Battles seeds that to give every player the same question. */
(function () {
  'use strict';
  if (window.HubConfetti) return;
  var MS = 500;
  var BOX = '.finish,.finbox,.donecard,.donebox,.tdone,.tfin,.tyfin,.exam-done,.tq-next,.done-panel';
  // boxes that finish only a part, a demo or a proof the app did itself
  var NOTDONE = /^\s*(part\b.{0,24}?(done|complete)|you explored)|you used show solution here/i;
  var REVEAL = /^\W*(show|reveal|see the|solution|fill it in|skip|give up|press them|guide me|i give up)/i;
  var STAY = /^\W*(next step|next part|next$|continue|go on|carry on|on to|got it|ok$|(show |get )?(a )?hint|need a hint|check|confirm)/i;   // these keep what came before
  var MOVE = /^\W*(next (question|unfinished|proof|diagram|theorem)|new |another|try another|redo|question \d|submit|finish test|quit|see my results|start|back|previous|close|explore|cheat sheet|test yourself|hide|review|undo|clear)/i;
  var BARS = 'nav,[role=tablist],[role=tab],#tabs,.tabs,#levels,.levels,#modes,.modes,.lvls,#lv,.ptabs,.tdots,#tDots,#tyDots,#tbar,#tBar,.tbar,#hubHome,#hubStars,#ownerBar,#ownerPanel';

  var own = false, was = false, last = 0, box = null, roots = [document];

  /* ---------- has a question just been finished? ---------- */
  function text(e) { return (e.textContent || '').replace(/\s+/g, ' ').trim(); }
  function findBox() {
    for (var i = 0; i < roots.length; i++) {
      var l = roots[i].querySelectorAll(BOX);
      for (var j = 0; j < l.length; j++) {
        var e = l[j], t;
        if (!e.getClientRects().length || !(t = text(e)) || NOTDONE.test(t)) continue;
        var part = e.closest('section.part');   // Trigo Master: several parts, each with its own box
        if (part && part.parentElement.querySelector('.part.active,.part.locked')) continue;
        return e;
      }
    }
    return null;
  }
  function look() {
    box = findBox();
    if (box && !was) solved();
    was = !!box;
  }
  function solved() {
    if (!own || Date.now() - last < 1500) return;
    last = Date.now();
    try { dispatchEvent(new CustomEvent('hub:solved')); } catch (e) {}   // counted by live.js
    // after the app has put its finish box on the page and scrolled to it
    setTimeout(function () { burst(box || findBox()); }, 60);
  }

  /* ---------- what the student did last ---------- */
  // tapping an answer box is not an answer yet; typing in it is (.mb, .mq, .box: the answer boxes of some A Math apps)
  var FIELD = 'textarea,math-field,.mb,.mq,input:not([type=checkbox]):not([type=radio]):not([type=range])' + (/\/calculus\//.test(location.pathname) ? ',.box' : '');
  var timers = [], down = null;
  function act(e) {
    var t = (e.composedPath && e.composedPath()[0]) || e.target;
    if (!t || !t.closest) return;
    if (e.type === 'pointerdown') { down = e; look(); return; }
    var b = t.closest('button,[role=button],a,summary'), w = b ? text(b) : '';
    if (e.type === 'keydown' && b) return;   // the click that follows counts
    if (e.type === 'input' && !e.isTrusted) return;   // the app filled the box in itself
    look();
    var typed = e.type !== 'keydown' || (e.key.length === 1 && !e.ctrlKey && !e.metaKey) || e.key === 'Backspace' || e.key === 'Delete';   // Enter is like Check
    if (/^(click|pointerup)$/.test(e.type) && t.closest(FIELD) && (e.type === 'click' || (down && Math.abs(e.clientX - down.clientX) + Math.abs(e.clientY - down.clientY) < 12))) typed = false;
    if (t.closest(BARS) || (b && (b.matches('a[href],summary') || REVEAL.test(w) || /^(show|reveal|sol)/i.test(b.dataset.act || '') || MOVE.test(w)))) own = false;
    else if (typed && !STAY.test(w)) own = true;
    timers.forEach(clearTimeout);
    timers = [0, 80, 200, 400, 650, 1000, 1500, 2200, 3000].map(function (ms) { return setTimeout(look, ms); });
  }
  ['pointerdown', 'pointerup', 'click', 'keydown', 'input', 'drop'].forEach(function (n) { addEventListener(n, act, true); });

  /* ---------- the animation ---------- */
  var COL = ['#f5b301', '#e5484d', '#2f5bd3', '#1f9d61', '#8b5cf6', '#ff7a1a', '#ec4899'], seed = 1;
  function rnd() { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }
  function burst(from) {
    var still = false; try { still = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    if (still || !document.body || document.getElementById('hubConfetti')) return;
    var W = document.documentElement.clientWidth, H = innerHeight, d = Math.min(devicePixelRatio || 1, 2);
    var c = document.createElement('canvas'), x = c.getContext('2d'); if (!x) return;
    c.id = 'hubConfetti'; c.setAttribute('aria-hidden', 'true');
    c.width = W * d; c.height = H * d;
    c.style.cssText = 'position:fixed;left:0;top:0;width:' + W + 'px;height:' + H + 'px;margin:0;padding:0;border:0;background:none;pointer-events:none;z-index:2147482998';
    var r = from && from.getClientRects().length ? from.getBoundingClientRect() : null;
    var ox = r ? Math.min(Math.max(r.left + r.width / 2, W * .15), W * .85) : W / 2, oy = r ? Math.min(Math.max(r.top + r.height / 2, H * .3), H * .8) : H * .55;
    var size = Math.min(Math.max(W / 1200, .75), 1.4), P = [], i;
    seed = Date.now() >>> 0;
    for (i = 0; i < 120; i++) {
      var a = -Math.PI / 2 + (rnd() - .5) * Math.PI * 1.5, v = (160 + 420 * Math.sqrt(rnd())) * size;
      P.push({ x: Math.cos(a) * v, y: Math.sin(a) * v, s: (7 + 7 * rnd()) * size, r: rnd() * 6.3, w: (rnd() - .5) * 14, c: COL[i % COL.length], o: i % 4 === 0 });
    }
    document.body.appendChild(c);
    var t0 = 0;
    function frame(now) {
      if (!t0) t0 = now;
      var k = (now - t0) / MS; if (k >= 1) { c.remove(); return; }
      var out = 1 - Math.pow(1 - k, 3), fall = 170 * size * k * k;
      x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H);
      x.globalAlpha = k < .6 ? 1 : (1 - k) / .4;
      P.forEach(function (p) {
        x.save(); x.translate(ox + p.x * out, oy + p.y * out + fall); x.rotate(p.r + p.w * k); x.fillStyle = p.c;
        if (p.o) { x.beginPath(); x.arc(0, 0, p.s * .45, 0, 6.3); x.fill(); } else x.fillRect(-p.s / 2, -p.s * .3, p.s, p.s * .6);
        x.restore();
      });
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    setTimeout(function () { c.remove(); }, MS + 400);   // in a hidden tab no frames run
  }

  window.HubConfetti = { solved: solved, play: function () { burst(findBox()); } };

  function start() {
    // an app may draw inside a shadow root (Trigo Master's Graphs tab)
    document.querySelectorAll('*').forEach(function (e) { if (e.shadowRoot && e.tagName !== 'MATH-FIELD') roots.push(e.shadowRoot); });
    if (window.KH && KH.solved) { var k = KH.solved; KH.solved = function () { solved(); return k.apply(this, arguments); }; }
    was = !!findBox();
  }
  if (document.readyState === 'complete') start(); else addEventListener('load', start);
})();
