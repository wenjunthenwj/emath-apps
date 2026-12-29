/* Live class progress: sends a signed-in student's practice to the teacher dashboard and shows assigned units.
   Loaded by progress.js in every app, and by both hubs and the dashboard with a <script> tag.
   The same file is in emath-apps and amath-apps: change one, copy it to the other.

   - Uses the same Firebase project as Math Battles, through plain web requests (no Firebase library and no open
     connection, so students do not use up the free plan's 100 connections).
   - Each student's own record is kept in localStorage "mathhub.live", by class and name, and changed parts are sent
     to  tracker/classes/<YEAR><CLASS>/students/<device id>_<name code>.  Anything unsent goes out next time.
   - save.js (loaded first) keeps the student's whole progress in Firebase and holds the reset.
   - The teacher password is NOT in this file. It is kept in the database at tracker/teacherKey, where no page can
     read it. The rules (battles/database.rules.json) compare it with what the teacher types.
   - Set-up and data layout: teacher/SETUP.md in emath-apps. */
(function () {
  'use strict';
  if (window.HubLive) return;
  var KEY = 'AIzaSyCSXple8gUR8M-jixhmQOylFMNJpWGusds';   // public web key; the database rules protect the data
  var DB = 'https://math-battles-50a05-default-rtdb.asia-southeast1.firebasedatabase.app';
  var SIGNUP = 'https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=' + KEY;
  var REFRESH = 'https://securetoken.googleapis.com/v1/token?key=' + KEY;
  var NS = '';
  // testing on this computer only: localStorage "mathhub.liveTest" = address of a local Firebase emulator
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
    var tdb = localStorage.getItem('mathhub.liveTest');
    if (tdb) { DB = tdb; NS = '&ns=math-battles-50a05-default-rtdb'; }
  }
  var STORE = 'mathhub.live', SKIP = /\/(calculator|diagram-maker|battles|teacher)$/;
  var off = new URLSearchParams(location.search).get('mb') === '1';

  /* ---------- small helpers ---------- */
  function read(s, k) { try { return JSON.parse(s.getItem(k)); } catch (e) { return null; } }
  function write(s, k, v) { try { s.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function day(t) { var d = new Date(t); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }
  function starsFor(p) { return p > 90 ? 3 : p > 50 ? 2 : p > 20 ? 1 : 0; }
  function cleanClass(c) { return String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 9); }
  // the school year in front (save.js) gives every class a fresh start after a reset
  function room(c) { return 'classes/' + (window.HUB_YEAR || '') + c; }
  function cleanName(n) { return String(n || '').trim().replace(/\s+/g, ' ').slice(0, 40); }
  function code(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36); }
  function keyFor(id) { return id.replace(/\//g, '~').replace(/[.#$\[\]]/g, '_'); }

  // who is signed in: { name, cls, key }, or null (also null for the owner)
  function who() {
    var p = read(localStorage, 'mathhub.profile'); if (!p || !p.name) return null;
    var n = cleanName(p.name), c = cleanClass(p.cls);
    if (!n || !c || (n.replace(/\s+/g, '').toLowerCase() === 'wonjon' && c === 'AXOLOTL')) return null;
    return { name: n, cls: c, key: c + '|' + n.toLowerCase() };
  }

  /* ---------- Firebase: an anonymous account, kept in "box" (localStorage for students, sessionStorage for teachers) ---------- */
  // one tab at a time, so two pages opening together do not make two accounts
  function alone(name, fn) { return navigator.locks ? navigator.locks.request(name, fn) : Promise.resolve().then(fn); }
  function account(box, name) {
    var pending = null;
    function keep(tok, ref, uid, secs) { var a = { t: tok, r: ref, u: uid, x: Date.now() + (secs - 120) * 1000 }; write(box, name, a); return a; }
    function ask(url, body, type) {
      return fetch(url, { method: 'POST', headers: { 'Content-Type': type }, body: body }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) { var e = new Error('sign-in ' + r.status); e.status = r.status; throw e; } return j; });
      });
    }
    function make() { return ask(SIGNUP, '{"returnSecureToken":true}', 'application/json').then(function (j) { return keep(j.idToken, j.refreshToken, j.localId, +j.expiresIn || 3600); }); }
    return {
      get: function (fresh) {
        var a = read(box, name);
        if (!fresh && a && a.x > Date.now()) return Promise.resolve(a);
        if (pending) return pending;
        pending = alone(name, function () {
        var a = read(box, name); if (!fresh && a && a.x > Date.now()) return a;   // another tab got there first
        return (a && a.r ? ask(REFRESH, 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(a.r), 'application/x-www-form-urlencoded')
          .then(function (j) { return keep(j.id_token, j.refresh_token, j.user_id, +j.expires_in || 3600); },
            function (e) { if (e.status === 400) return make(); throw e; }) : make()); });
        pending.then(function () { pending = null; }, function () { pending = null; });
        return pending;
      },
      uid: function () { var a = read(box, name); return a ? a.u : ''; },
      forget: function () { box.removeItem(name); }
    };
  }
  function url(path, a, extra) { return DB + '/tracker/' + path + '.json?auth=' + encodeURIComponent(a.t) + NS + (extra || ''); }
  function call(acc, method, path, body, keepalive) {
    return acc.get().then(function (a) {
      return fetch(url(typeof path === 'function' ? path(a.u) : path, a, method === 'GET' ? '' : '&print=silent'),
        { method: method, body: body === undefined ? undefined : JSON.stringify(body), keepalive: !!keepalive });
    }).then(function (r) {
      if (!r.ok) { var e = new Error('database ' + r.status); e.status = r.status; throw e; }
      return method === 'GET' ? r.json() : true;
    });
  }
  var me = account(localStorage, 'mathhub.fb'), boss = account(sessionStorage, 'mathhub.fbTeacher');

  /* ---------- the student's record ----------
     Per app: v visits, ms time, c checks, ok questions solved, d solved per day { 20270115: 4 }, n tests taken,
     p the same per part, only for an app that serves two topics and sets window.HUB_PART { 'Sec 3': { 20270115: 2 } },
     u the app's own tabs along the top, in order, also those not used yet:
       [[tab name, solved, answers checked, seconds, last used in minutes, [easy, medium, hard solved]], ...]
     t latest tests [[test name, %, when], ...], b best % per test [[test name, %], ...], l last used */
  function store() { var s = read(localStorage, STORE); return s && s.who ? s : { v: 1, who: {} }; }
  function blank() { return { v: 0, ms: 0, c: 0, ok: 0, d: {}, n: 0, t: [], b: [], l: 0 }; }
  function addTest(r, part, pct, when) {
    part = String(part || '').slice(0, 60); pct = Math.round(pct);
    r.n++; r.t.push([part, pct, when]); if (r.t.length > 20) r.t.shift();
    var b = r.b.filter(function (x) { return x[0] === part; })[0];
    if (b) b[1] = Math.max(b[1], pct); else if (r.b.length < 20) r.b.push([part, pct]);
  }
  function change(fn) {
    var w = who(); if (!w) return null;
    var s = store(), rec = s.who[w.key];
    if (!rec) { rec = s.who[w.key] = { a: {}, dirty: {} }; }
    if (fn) fn(rec);
    write(localStorage, STORE, s);
    return rec;
  }
  var here = null;   // this page's app, such as "emath-apps~sets"; "hub" on a hub
  function touch(fn) {
    if (off || !here || here === 'hub') return;
    change(function (rec) {
      var r = rec.a[here] || (rec.a[here] = blank());
      fn(r); r.l = Date.now();
      var ds = Object.keys(r.d).sort(); while (ds.length > 60) delete r.d[ds.shift()];
      rec.dirty[here] = (rec.dirty[here] || 0) + 1;
    });
  }

  /* ---------- the tabs along the top of an app (Notation, Like terms, ...) ----------
     Found by themselves in #tabs. In Test yourself the tabs are hidden, so that work belongs to no tab. */
  var LV = /^\W*(easy|medium|hard)\b/i;
  function shows(e) { return e.getClientRects().length > 0; }
  function isOn(e) { return ['aria-selected', 'aria-pressed', 'aria-checked'].some(function (a) { return e.getAttribute(a) === 'true'; }) || /(^| )(on|active|sel)( |$)/.test(e.className); }
  function tabName(b) {
    var c = b.cloneNode(true);
    [].forEach.call(c.querySelectorAll('svg,small,[aria-hidden=true],.ic,.sym,.no,.kn,.ti,.tc,.sl,.car'), function (x) { x.remove(); });
    [].forEach.call(c.querySelectorAll('.fr'), function (f) { f.textContent = f.children.length === 2 ? f.children[0].textContent + '/' + f.children[1].textContent + ' ' : f.textContent; });
    return c.textContent.replace(/1\/2 /g, '½').replace(/\s+/g, ' ').replace(/^[^\w(½]*(\d+\. )?/, '').trim().slice(0, 40);
  }
  function tabsNow() {
    var bs = [].filter.call(document.querySelectorAll('#tabs button, #tabRowBox [aria-label=Section] button'), function (b) { return !/^\W*(easy|medium|hard|explore|new question)\b/i.test(b.textContent); });
    // an app that serves two topics says which one a tab belongs to: "Sec 3: Word problems"
    var names = bs.map(function (b, i) { var g = window.HUB_TABGROUP ? HUB_TABGROUP(i) : ''; return (g ? g + ': ' : '') + tabName(b); }), test = document.getElementById('testPick'), on = -1;
    // two tabs with the same words: "Word problems" and "Word problems (2)"
    names = names.map(function (n, i) { var k = names.slice(0, i).filter(function (x) { return x === n; }).length; return k ? n + ' (' + (k + 1) + ')' : n; });
    if (!(test && shows(test)) && !document.querySelector('body.intest,body.testing')) bs.forEach(function (b, i) { if (on < 0 && shows(b) && isOn(b)) on = i; });
    var lv = [].filter.call(document.querySelectorAll('button'), function (b) { return LV.test(b.textContent) && b.textContent.length < 20 && shows(b) && isOn(b); })[0];
    return { names: names, on: on, lv: lv ? ['easy', 'medium', 'hard'].indexOf(LV.exec(lv.textContent)[1].toLowerCase()) : -1 };
  }
  // fn changes the row of the tab the student is in now
  function inTab(r, fn) {
    var t; try { t = tabsNow(); } catch (e) { return; }
    if (!t.names.length) return;
    var old = r.u || [];
    r.u = t.names.slice(0, 16).map(function (n) { return old.filter(function (x) { return x[0] === n; })[0] || [n, 0, 0, 0, 0, [0, 0, 0]]; });
    var row = r.u[t.on]; if (!row) return;
    row[4] = Math.floor(Date.now() / 60000); if (fn) fn(row, t.lv);
  }

  /* ---------- sending ---------- */
  var timer = 0, due = 0, busy = false, again = false, stop = 0, fails = 0, seen = Date.now();
  function soon(ms) {
    if (off || !who() || Date.now() < stop) return;
    var at = Date.now() + ms;
    if (timer && due <= at) return;
    clearTimeout(timer); due = at; timer = setTimeout(function () { timer = 0; push(); }, ms);
  }
  // the database takes at most 5000 characters per app
  function small(r) {
    var j = JSON.stringify(r); if (j.length <= 4900) return j;
    r = JSON.parse(j); while (j.length > 4900 && r.t.length) { r.t.shift(); j = JSON.stringify(r); }
    if (j.length > 4900) { delete r.u; j = JSON.stringify(r); }
    return j;
  }
  function push(leaving) {
    var w = who(); if (off || !w || !here || Date.now() < stop) return;
    if (busy && !leaving) { again = true; return; }
    var rec = change(null), sent = {}, body = { n: w.name, at: { '.sv': 'timestamp' }, on: leaving ? '' : here };
    Object.keys(rec.dirty).forEach(function (k) { if (rec.a[k]) { sent[k] = rec.dirty[k]; body['a/' + k] = small(rec.a[k]); } });
    if (leaving && !read(localStorage, 'mathhub.fb')) return;
    busy = true;
    call(me, 'PATCH', function (uid) { return room(w.cls) + '/students/' + uid + '_' + code(w.key); }, body, leaving).then(function () {
      fails = 0;
      var s = store(), r = s.who[w.key];
      if (r) { Object.keys(sent).forEach(function (k) { if (r.dirty[k] === sent[k]) delete r.dirty[k]; }); write(localStorage, STORE, s); }
    }, function (e) {
      if (e.status === 401 || e.status === 403) me.get(fails === 0).catch(function () {});
      fails++; stop = Date.now() + Math.min(600000, 15000 * Math.pow(2, fails)); setTimeout(function () { soon(0); }, stop - Date.now() + 50);
    }).then(function () { busy = false; if (again) { again = false; soon(1500); } });
  }

  function start(id) {
    if (off || here || SKIP.test(id)) return;
    here = id === 'hub' ? 'hub' : keyFor(id);
    var since = document.visibilityState === 'visible' ? Date.now() : 0;
    function clock() {
      var now = Date.now(), add = since ? Math.min(now - since, 60000) : 0;
      since = document.visibilityState === 'visible' ? now : 0;
      if (add > 0) touch(function (r) { r.ms += add; inTab(r, function (x) { x[3] += Math.round(add / 1000); }); });
    }
    if (window.HubSave) HubSave.ready(id === 'hub');
    addEventListener('hub:restored', drawTasks);
    touch(function (r) { r.v++; });
    soon(700);
    ['pointerdown', 'keydown'].forEach(function (n) { addEventListener(n, function () { if (Date.now() - seen > 300000) soon(500); seen = Date.now(); }, true); });
    // while the page is in front and used in the last 5 minutes: "online now" on the dashboard
    setInterval(function () { clock(); if (document.visibilityState === 'visible' && Date.now() - seen < 300000) soon(0); }, 45000);
    document.addEventListener('visibilitychange', function () {
      clock(); seen = Date.now();
      if (document.visibilityState === 'visible') soon(600); else { clearTimeout(timer); timer = 0; push(true); }
    });
    // before the app changes tab, the time so far goes to the tab being left
    addEventListener('click', function (e) {
      if (here === 'hub' || !e.target || !e.target.closest || !e.target.closest('#tabs button, #tabRowBox button')) return;
      clock(); setTimeout(function () { touch(function (r) { inTab(r); }); soon(1500); }, 150);
    }, true);
    function first() { setTimeout(function () { touch(function (r) { inTab(r); }); }, 300); }
    if (document.readyState === 'complete') first(); else addEventListener('load', first);
    addEventListener('hub:check', function () { touch(function (r) { r.c++; inTab(r, function (x) { x[2]++; }); }); soon(8000); });
    addEventListener('hub:solved', function () { 
      touch(function (r) {
        var d = day(Date.now()), part = '';
        r.ok++; r.d[d] = (r.d[d] || 0) + 1;
        inTab(r, function (x, lv) { x[1]++; if (lv >= 0) x[5][lv]++; });
        try { part = window.HUB_PART ? String(HUB_PART()) : ''; } catch (e) {}
        if (part) { r.p = r.p || {}; var p = r.p[part] = r.p[part] || {}; p[d] = (p[d] || 0) + 1; }
      });
      soon(1200);
    });
    addEventListener('hub:test', function (e) { touch(function (r) { addTest(r, e.detail.part, e.detail.pct, Date.now()); }); soon(600); });
    addEventListener('online', function () { stop = 0; soon(500); });
  }

  /* ---------- assigned units ----------
     { id app key, title, sub, href, q questions to solve, s stars to earn, due "2027-01-20" or "", note, at, pf test name prefix }
     Work counts from the day the unit was assigned. recs: this student's record for the app, one per device. */
  function work(as, recs) {
    var from = day(as.at || 0), q = 0, best = -1, used = false;
    recs.forEach(function (r) {
      if (!r) return;
      var d = (as.pf ? (r.p || {})[as.pf] : r.d) || {};
      Object.keys(d).forEach(function (k) { if (+k >= from) q += d[k]; });
      (r.t || []).forEach(function (t) { if (day(t[2]) >= from && (!as.pf || String(t[0]).indexOf(as.pf) === 0)) best = Math.max(best, t[1]); });
      if (!as.pf && r.l && day(r.l) >= from) used = true;
    });
    var st = best < 0 ? 0 : starsFor(best), parts = [];
    if (as.q) parts.push(Math.min(1, q / as.q));
    if (as.s) parts.push(Math.min(1, st / as.s));
    var f = parts.length ? parts.reduce(function (a, b) { return a + b; }, 0) / parts.length : used ? 1 : 0;
    return { q: q, best: best, stars: st, part: f, done: f >= 1, started: used || q > 0 || best >= 0 };
  }
  function goal(as) {
    var g = [];
    if (as.q) g.push('solve ' + as.q + ' question' + (as.q === 1 ? '' : 's'));
    if (as.s) g.push('earn ' + as.s + ' star' + (as.s === 1 ? '' : 's') + ' in Test yourself');
    var t = g.join(' and ') || 'open the app'; return t.charAt(0).toUpperCase() + t.slice(1);
  }
  function dueText(d) {
    if (!/^\d{4}-\d\d-\d\d$/.test(d || '')) return null;
    var p = d.split('-'), t = new Date(+p[0], p[1] - 1, +p[2]), now = new Date(); now.setHours(0, 0, 0, 0);
    var n = Math.round((t - now) / 864e5);
    return { late: n < 0, days: n, text: n === 0 ? 'Due today' : n === 1 ? 'Due tomorrow' : (n < 0 ? 'Was due ' : 'Due ') + t.toLocaleDateString('en-SG', { weekday: 'short', day: 'numeric', month: 'short' }) };
  }
  function okHref(h) { return /^\/(emath|amath)-apps\/[\w\-\/?=&.]*$/.test(h || '') ? h : '#'; }

  var tasks = null, tasksFor = '';
  function drawTasks() {
    var box = document.getElementById('liveTasks'), w = who(), spot = document.querySelector('main');
    if (!spot) return;
    var list = w && tasks && tasksFor === w.cls ? Object.keys(tasks).map(function (k) { return tasks[k]; }).filter(function (a) { return a && a.title; }) : [];
    if (!list.length) { if (box) box.remove(); return; }
    if (!box) {
      var st = document.createElement('style');
      st.textContent = '#liveTasks{padding:16px 18px;margin-bottom:16px;border-top:5px solid var(--mark,#ffc94d)}#liveTasks h2{font-size:1.15rem}#liveTasks ul{list-style:none;margin:8px 0 0;padding:0}' +
        '#liveTasks li{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;padding:11px 0;border-top:1px solid var(--line)}#liveTasks .lt{flex:1 1 300px}#liveTasks .lt b{display:block;font-size:1.02rem}#liveTasks .lt span{display:block;color:var(--muted);font-size:.88rem}#liveTasks .lt .note{color:var(--ink)}' +
        '#liveTasks .lp{flex:0 1 230px;font-size:.86rem;color:var(--muted)}#liveTasks .lp i{display:block;height:9px;border-radius:9px;background:var(--none,#ebe7f3);overflow:hidden;margin-bottom:4px}#liveTasks .lp i u{display:block;height:100%;background:var(--accent)}#liveTasks .dn .lp i u{background:#2e7d32}#liveTasks .dn .lp{color:#2e7d32;font-weight:700}#liveTasks .late{color:#c62828;font-weight:700}';
      document.head.appendChild(st);
      box = document.createElement('section'); box.id = 'liveTasks'; box.className = 'card'; box.setAttribute('aria-label', 'Assigned by your teacher');
      var si = document.getElementById('signin'); spot.insertBefore(box, si ? si.nextSibling : spot.firstChild);
    }
    var rec = store().who[w.key] || { a: {} };
    list = list.map(function (a) { return { a: a, w: work(a, [rec.a[a.id]].concat(window.HubSave ? HubSave.others(a.id, me.uid()) : [])), d: dueText(a.due) }; });
    list.sort(function (x, y) { return x.w.done - y.w.done || (x.a.due || '9') .localeCompare(y.a.due || '9') || (x.a.at || 0) - (y.a.at || 0); });
    var left = list.filter(function (x) { return !x.w.done; }).length;
    box.innerHTML = '<h2>From your teacher: ' + (left ? left + ' unit' + (left === 1 ? '' : 's') + ' to do' : 'all done, well done!') + '</h2><ul>' + list.map(function (x) {
      var a = x.a, k = x.w, bits = [];
      if (a.q) bits.push(Math.min(k.q, a.q) + ' of ' + a.q + ' solved');
      if (a.s) bits.push(k.stars + ' of ' + a.s + ' ★');
      return '<li class="' + (k.done ? 'dn' : '') + '"><div class="lt"><b>' + esc(a.title) + '</b><span>' + esc(a.sub || '') + '</span><span>' + esc(goal(a)) + (x.d ? ' · <em style="font-style:normal" class="' + (x.d.late && !k.done ? 'late' : '') + '">' + x.d.text + '</em>' : '') + '</span>' + (a.note ? '<span class="note">“' + esc(a.note) + '”</span>' : '') + '</div>' +
        '<div class="lp"><i><u style="width:' + Math.round(100 * k.part) + '%"></u></i>' + (k.done ? '✓ Done' : bits.join(' · ') || 'Not opened yet') + '</div><a class="btn ' + (k.done ? '' : 'primary') + '" href="' + esc(okHref(a.href)) + '">' + (k.done ? 'Open again' : 'Start') + '</a></li>';
    }).join('') + '</ul>';
  }
  var asked = 0;
  function getTasks() {
    var w = who(); if (!w) { tasks = null; tasksFor = ''; asked = 0; drawTasks(); return; }
    if (tasksFor !== w.cls) { tasks = null; asked = 0; drawTasks(); }
    if (Date.now() - asked < 10000) return;
    asked = Date.now();
    call(me, 'GET', room(w.cls) + '/assign').then(function (d) { var x = who(); if (!x || x.cls !== w.cls) return; tasks = d || {}; tasksFor = w.cls; drawTasks(); }, function () {});
  }
  // called by a hub once its page is ready, and again when the student signs in or out
  function hub() {
    if (!here) {
      start('hub');
      setInterval(function () { if (document.visibilityState === 'visible' && Date.now() - seen < 1800000) getTasks(); }, 60000);
      ['pageshow', 'focus'].forEach(function (n) { addEventListener(n, function () { drawTasks(); getTasks(); }); });
    }
    if (who()) { stop = 0; soon(300); }
    getTasks();
  }

  /* ---------- teacher sign-in ---------- */
  function secret(s) { return String(s || '').toLowerCase().replace(/\s+/g, ''); }
  window.HubLive = {
    start: start, hub: hub, room: room,
    // for save.js
    db: function (method, path, body, keepalive) { return call(me, method, path, body, keepalive); },
    move: function (from, to) {
      var s = store(), a = s.who[from]; if (!a || s.who[to]) return;
      s.who[to] = a; delete s.who[from]; Object.keys(a.a).forEach(function (k) { a.dirty[k] = 1; }); write(localStorage, STORE, s);
    },
    compact: function (key) {
      var r = store().who[key], o = {}; if (!r) return '';
      Object.keys(r.a).forEach(function (k) { var x = r.a[k]; o[k] = { d: x.d, t: x.t, l: x.l }; if (x.p) o[k].p = x.p; });
      return JSON.stringify(o);
    },
    work: work, goal: goal, dueText: dueText, starsFor: starsFor, day: day, esc: esc, cleanClass: cleanClass, okHref: okHref,
    // a class starts with a number or is short (1C7); anything longer may be the teacher password
    maybeTeacher: function (cls) { return /^[a-z]\S{7,}$/.test(secret(cls)); },
    // true: signed in as a teacher in this tab. false: wrong password. Rejects when Firebase cannot be reached.
    teacherLogin: function (pass) {
      return call(boss, 'PUT', function (uid) { return 'teachers/' + uid; }, secret(pass)).then(function () { write(sessionStorage, 'mathhub.isTeacher', 1); return true; },
        function (e) { if (e.status === 401 || e.status === 403) return false; throw e; });
    },
    isTeacher: function () { return !!read(sessionStorage, 'mathhub.isTeacher'); },
    teacherOut: function () {
      function bye() { boss.forget(); sessionStorage.removeItem('mathhub.isTeacher'); }
      return call(boss, 'DELETE', function (uid) { return 'teachers/' + uid; }).then(bye, bye);
    },
    teacher: function (method, path, body) { return call(boss, method, path, body); },
    streamUrl: function (path, fresh) { return boss.get(fresh).then(function (a) { return url(path, a); }); },
    dashboard: '/emath-apps/teacher/'
  };
})();
