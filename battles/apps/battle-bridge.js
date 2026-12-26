/* =====================================================================
   MATH BATTLES BRIDGE
   Lets Math Battles open this app inside a battle.
   It does NOTHING when the app is opened normally. It only switches on
   when the web address contains  ?mb=1  (Math Battles adds this).
   In battle mode it:
     - gives both players the same random question (shared seed)
     - keeps the student's normal saved progress untouched
     - hides the app's menus, "New question" and "Show answer" buttons
     - tells Math Battles how many steps are done, and when the question is finished
     - locks the app for a few seconds after every wrong answer (longer each time),
       so guessing or clicking randomly doesn't pay off
   To use it in a new app, add this line near the top of the app's <head>:
     <script src="battle-bridge.js"></script>
   ===================================================================== */
(function () {
  var q = new URLSearchParams(location.search);
  if (q.get("mb") !== "1") return;

  // 1. Same random numbers for everyone in the battle
  var a = (Number(q.get("seed")) || 1) >>> 0;
  Math.random = function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  // 2. Private memory storage, so a battle never changes the student's saved progress
  var mem = {};
  var store = {
    getItem: function (k) { return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null; },
    setItem: function (k, v) { mem[k] = String(v); }, removeItem: function (k) { delete mem[k]; },
    clear: function () { mem = {}; }, key: function (i) { return Object.keys(mem)[i] || null; },
    get length() { return Object.keys(mem).length; }
  };
  try { Object.defineProperty(window, "localStorage", { value: store, configurable: true }); } catch (e) {}

  // 3. Hide menus and anything that would skip or reveal the answer
  var BLOCK = ["new", "newq", "next", "show", "sol", "psol", "pshow", "scshow", "skshow", "solveshow", "reveal", "showme", "solprev", "solnext"];
  var css = "header.top,nav.tabs,#tabs,.modes,#modes,.modeblurb,#modeblurb,#blurb,.foot,.credit,.tpview,#tpview,#newq,#testbtn,#tbar,#tend,#reset,"
    + BLOCK.map(function (b) { return '[data-act="' + b + '"]'; }).join(",") + "{display:none!important}"
    + ".page{padding-top:10px!important}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  document.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest("[data-act],#newq,#testbtn");
    if (t && (BLOCK.indexOf(t.dataset.act) >= 0 || t.id === "newq" || t.id === "testbtn")) { e.stopImmediatePropagation(); e.preventDefault(); }
  }, true);

  // 4. Wrong-answer lock. A wrong answer is spotted when, just after a click or Enter,
  //    the app shows red feedback (.fb.bad) that is new, or shakes it again.
  var LOCKS = (q.get("lock") || "5-10-15-20").split("-").map(Number).filter(function (n) { return n > 0; });
  var wrongs = 0, lockUntil = 0, act = null, cover = null, coverTimer = null;
  function badEls() { return Array.prototype.slice.call(document.querySelectorAll(".fb.bad")).filter(function (e) { return e.offsetParent !== null || e.getClientRects().length; }); }
  function isHint(t) { var b = t.closest && t.closest("button,[data-act]"); return !!b && (/hint|help|tip/i.test(b.getAttribute("data-act") || "") || /hint/i.test(b.textContent || "")); }
  function isSubmit(e) {
    if (e.type === "keydown") return e.key === "Enter";
    var b = e.target.closest && e.target.closest("button,[data-act]");
    return !!b && (/^\s*(check|confirm|submit)/i.test(b.textContent || "") || /check|chk|submit/i.test(b.getAttribute("data-act") || ""));
  }
  function locked() { return Date.now() < lockUntil; }
  function blockIfLocked(e) { if (locked()) { e.stopImmediatePropagation(); e.preventDefault(); return true; } return false; }
  function startAct(e) {
    if (blockIfLocked(e)) return;
    if (e.type === "keydown" && e.key !== "Enter") return;
    if (isHint(e.target)) { act = null; return; }
    var prev = new Map(); badEls().forEach(function (el) { prev.set(el, el.textContent); });
    var texts = {}; prev.forEach(function (t) { texts[t] = 1; });
    act = { at: Date.now(), prev: prev, texts: texts, submit: isSubmit(e) };
  }
  ["pointerdown", "pointerup", "mousedown", "touchstart", "click", "keydown", "input", "change", "dragstart", "drop"].forEach(function (ev) {
    document.addEventListener(ev, ev === "click" || ev === "keydown" || ev === "pointerup" ? startAct : blockIfLocked, true);
  });
  var shaken = null;   // elements whose "shake" class was switched on just now
  function spotWrong() {
    if (!act || Date.now() - act.at > 1500) return false;
    var bad = badEls().some(function (el) {
      var isNew = !act.prev.has(el), changed = !isNew && act.prev.get(el) !== el.textContent;
      if (changed || (isNew && !act.texts[el.textContent])) return true;            // a different red message
      if (shaken && (shaken.has(el) || Array.prototype.some.call(el.querySelectorAll(".shake"), function (x) { return shaken.has(x); }))) return true;
      return isNew && act.submit;                                                     // same message again after pressing Check / Enter
    }) || (shaken && act.submit && Array.prototype.some.call(document.querySelectorAll(".shake"), function (x) { return shaken.has(x) && x.closest(".step.now"); }));
    return bad;
  }
  function lockFor(sec) {
    lockUntil = Date.now() + sec * 1000;
    if (!cover) {
      cover = document.createElement("div");
      cover.setAttribute("style", "position:fixed;inset:0;z-index:2147483647;display:flex;align-items:flex-start;justify-content:center;padding-top:18vh;background:rgba(255,255,255,.25);cursor:not-allowed;font:600 20px system-ui,sans-serif;color:#7a1f1f");
      document.body.appendChild(cover);
    }
    cover.hidden = false; cover.style.display = "flex";
    var card = "<div style='background:#fff;border:2px solid #e05848;border-radius:16px;padding:18px 26px;box-shadow:0 8px 30px rgba(0,0,0,.15);text-align:center;max-width:420px'>";
    clearInterval(coverTimer);
    var tick = function () {
      var left = Math.ceil((lockUntil - Date.now()) / 1000);
      if (left <= 0) { clearInterval(coverTimer); cover.style.display = "none"; return; }
      cover.innerHTML = card + "\u2717 Wrong answer" + (wrongs > 1 ? " (" + wrongs + " so far)" : "") + "<div style='font-size:42px;margin:6px 0'>" + left + "s</div><div style='font:500 15px system-ui,sans-serif;color:#555'>Check your working while you wait.<br>Each wrong answer makes the wait longer.</div></div>";
    };
    tick(); coverTimer = setInterval(tick, 250);
  }

  function send(msg) { msg.mb = true; try { parent.postMessage(msg, "*"); } catch (e) {} }

  // 5. Pick the section and level, then watch for progress and the finish card
  function start() {
    var tab = q.get("tab"), mode = q.get("mode");
    var mb = mode && document.querySelector('[data-mode="' + mode + '"]');
    if (mb && mb.getAttribute("aria-pressed") !== "true" && mb.getAttribute("aria-selected") !== "true") mb.click();
    var tb = tab && document.querySelector('[data-tab="' + tab + '"]');
    if (tb && tb.getAttribute("aria-selected") !== "true") tb.click();
    var done = false, last = "";
    function check() {
      var steps = document.querySelectorAll("#steps .step").length, ok = document.querySelectorAll("#steps .step.done").length;
      var sig = ok + "/" + steps;
      if (sig !== last) { last = sig; send({ type: "progress", done: ok, total: steps }); }
      if (!done && (document.querySelector(".finish") || (steps > 0 && ok === steps))) { done = true; send({ type: "done" }); }
      if (!done && spotWrong()) {
        act = null; wrongs++;
        lockFor(LOCKS[Math.min(wrongs, LOCKS.length) - 1] || 5);
        send({ type: "wrong", n: wrongs });
      }
      shaken = null;
    }
    new MutationObserver(function (list) {
      list.forEach(function (m) {
        if (m.type === "attributes" && m.target.classList && m.target.classList.contains("shake") && !(m.oldValue || "").split(" ").includes("shake")) (shaken = shaken || new Set()).add(m.target);
        if (m.type === "childList") m.addedNodes.forEach(function (n) { if (n.nodeType === 1 && n.querySelectorAll) { if (n.classList.contains("shake")) (shaken = shaken || new Set()).add(n); n.querySelectorAll(".shake").forEach(function (x) { (shaken = shaken || new Set()).add(x); }); } });
      });
      check();
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"], attributeOldValue: true });
    check();
    send({ type: "ready" });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(start, 0); });
  else setTimeout(start, 0);
})();

/* Look back: a finished step keeps its question, options and pictures (same lookback.js as the main apps). */
(function () {
  var me = document.currentScript, lb = document.createElement('script');
  lb.src = me && me.src ? new URL('lookback.js', me.src).href : 'lookback.js'; lb.defer = true;
  (document.head || document.documentElement).appendChild(lb);
})();
