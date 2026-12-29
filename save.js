/* Saved progress: keeps each student's progress in Firebase, so it is never lost and follows them to any device.
   progress.js loads it in every app before the app's own scripts; both hubs and the teacher dashboard load it with a <script> tag.
   The same file is in emath-apps and amath-apps: change one, copy it to the other.

   - What is saved: the hub record (emathhub.v1, mathhub.v1) and every key an app writes to localStorage. New apps are
     covered by themselves. The calculator, diagram maker and Math Battles are left out.
   - Where: tracker/saves/<YEAR><CLASS>/<name code>, sent through live.js.
   - Progress belongs to the signed-in student. When another student signs in on the same device, the first one's
     progress is put aside (and is in Firebase), and the other one's is brought in.
   - NOTHING HERE ERASES PROGRESS, except a new YEAR below. Change YEAR only when the owner asks for a reset. */
(function () {
  'use strict';
  if (window.HubSave) return;

  /* ---------- RESET FOR EVERYONE ----------
     To reset, change this to something not used before (2 letters or digits), in both repos: '27', then '28', or '7B'.
     Every device then starts empty and signed out, and the dashboard shows new, empty classes. The old progress is not
     deleted: on a device it moves to localStorage "mathhub.before", and in Firebase it stays under the old YEAR. */
  var YEAR = '27';
  window.HUB_YEAR = YEAR;

  var ls = localStorage, S = 'mathhub.save', HUBKEYS = { 'emathhub.v1': 1, 'mathhub.v1': 1 };
  // names used by the apps made before this file; newer apps are noticed when they write (see "noted")
  var OLD = /^(algebraMoves|emathTestWho|emath-|angleLab|approxlab|sliceofpi|mensLab|circle-|proof-stats|coordGeo|dal-|graphDetective|bracketLab|curveLab|indexlab|inequalityLab|balanceLab|graphLab|mlab-|neglab-|numberPatterns|percentageLab|pblocks-|ppl-|propfinder_|prwcLab|solidsStudio|quadLab|qeg\.|ratioRateLab|vlab-|tpl-|simEqLab|statsStudio|ttl-|vpl-|vpf-|binlab-|crl-|calcdd-|cge-|discriminant-finder|ll-|loglab-|pfl-|poly-|quadfn_|surds_|triglab:|tgl-|kx\.)/;
  var NEVER = /^(mathhub\.|emathhub\.|mb-|amb-|fx97|edm-|mms-|g1|xlpractice|firebase|__|\/)/;
  function get(k) { try { return JSON.parse(ls.getItem(k)); } catch (e) { return null; } }
  function set(k, v) { try { ls.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function noted() { return get('mathhub.keys') || {}; }
  function mine() {   // the names of everything saved for the student using this device now
    var n = noted(), out = [];
    for (var i = 0; i < ls.length; i++) { var k = ls.key(i); if (HUBKEYS[k] || (!NEVER.test(k) && (OLD.test(k) || n[k]))) out.push(k); }
    return out;
  }
  function hash(s) { var h = 5381; s = String(s); for (var i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36) + s.length; }
  function enc(k) { return k.replace(/[^A-Za-z0-9_\-]/g, function (c) { return '~' + ('000' + c.charCodeAt(0).toString(16)).slice(-4); }); }
  function dec(k) { return k.replace(/~([0-9a-f]{4})/g, function (m, h) { return String.fromCharCode(parseInt(h, 16)); }); }
  function owner(p) { return String(p.name).replace(/\s+/g, '').toLowerCase() === 'wonjon' && String(p.cls).trim().toLowerCase() === 'axolotl'; }
  function who() {   // "1C7|tan wei ling", '#owner', or '' when nobody is signed in
    var p = get('mathhub.profile'); if (!p || !p.name) return '';
    if (owner(p)) return '#owner';
    var c = String(p.cls || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 9), n = String(p.name).trim().replace(/\s+/g, ' ').slice(0, 40).toLowerCase();
    return c && n ? c + '|' + n : '';
  }

  /* ---------- reset ---------- */
  if (ls.getItem('mathhub.gen') !== YEAR) (function () {
    var p = get('mathhub.profile'), old = {}, gone = mine().concat(['mathhub.live', S, 'mathhub.active', 'mathhub.starsOutbox', 'emathhub.starsOutbox']);
    if (p && !owner(p)) gone.push('mathhub.profile');
    gone.forEach(function (k) { var v = ls.getItem(k); if (v !== null) { old[k] = v; ls.removeItem(k); } });
    if (Object.keys(old).length) set('mathhub.before', old);
    ls.setItem('mathhub.gen', YEAR);
  })();

  /* ---------- whose progress is on this device ----------
     box.who[student] = { s: { key: { h, t } } what Firebase had last, k: { key: value } progress put aside, at, todo } */
  function box() { var b = get(S); return b && b.who ? b : { who: {} }; }
  function slot(b, w) { return b.who[w] || (b.who[w] = { s: {}, k: null, at: 0 }); }
  function settle() {
    var now = who(), was = ls.getItem('mathhub.active') || '';
    if (now === was) return false;
    var b = box();
    if (was) {
      var out = slot(b, was), keep = {};
      mine().forEach(function (k) { keep[k] = ls.getItem(k); });
      out.k = keep; out.at = Date.now(); out.todo = changed(keep, out.s).length > 0 && was !== '#owner';
      // a shared device: forget the oldest ones that are safely in Firebase
      var names = Object.keys(b.who).filter(function (w) { return w !== now && w !== was && !b.who[w].todo && w !== '#owner'; }).sort(function (x, y) { return b.who[x].at - b.who[y].at; });
      while (names.length > 10) delete b.who[names.shift()];
      if (!set(S, b)) { names.forEach(function (w) { delete b.who[w]; }); if (!set(S, b)) return false; }   // storage full
      Object.keys(keep).forEach(function (k) { ls.removeItem(k); });
    }
    if (now) {
      var inn = slot(b, now), put = inn.k;
      if (put) Object.keys(put).forEach(function (k) { var here = ls.getItem(k); ls.setItem(k, here === null ? put[k] : join(k, here, put[k])); });
      inn.k = null; inn.todo = false; set(S, b);
    }
    ls.setItem('mathhub.active', now);
    return true;
  }

  /* ---------- joining two copies: never loses progress ---------- */
  function deep(a, b) {
    if (a === undefined || a === null) return b; if (b === undefined || b === null) return a;
    if (typeof a === 'number' && typeof b === 'number') return Math.max(a, b);
    if (Array.isArray(a) && Array.isArray(b)) return b.length > a.length ? b : a;
    if (typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
      if (typeof a.when === 'number' && typeof b.when === 'number') return b.when > a.when ? b : a;   // a test result
      var o = {}; Object.keys(a).concat(Object.keys(b)).forEach(function (k) { o[k] = deep(a[k], b[k]); }); return o;
    }
    return a;
  }
  function joinHub(a, b) {
    var o = { v: 1, apps: {}, self: Object.assign({}, b.self, a.self) };
    Object.keys(Object.assign({}, a.apps, b.apps)).forEach(function (k) {
      var x = a.apps[k], y = b.apps[k]; if (!x || !y) { o.apps[k] = x || y; return; }
      var r = o.apps[k] = Object.assign({}, y, x), seen = {};
      ['visits', 'ms', 'checks', 'newq', 'last'].forEach(function (f) { r[f] = Math.max(x[f] || 0, y[f] || 0); });
      r.first = Math.min(x.first || Infinity, y.first || Infinity); if (!isFinite(r.first)) r.first = r.last;
      r.tests = (x.tests || []).concat(y.tests || []).filter(function (t) { var i = t.t + '|' + t.p + '|' + t.s; if (seen[i]) return false; seen[i] = 1; return true; }).sort(function (p, q) { return p.t - q.t; });
    });
    return o;
  }
  function join(k, a, b) {
    if (a === b) return a;
    var x, y; try { x = JSON.parse(a); y = JSON.parse(b); } catch (e) { return a; }
    if (HUBKEYS[k]) return x && x.apps ? (y && y.apps ? JSON.stringify(joinHub(x, y)) : a) : b;
    return JSON.stringify(deep(x, y));
  }

  /* ---------- Firebase ---------- */
  function changed(vals, s) { return Object.keys(vals).filter(function (k) { return vals[k] !== null && vals[k].length < 200000 && (!s[k] || s[k].h !== hash(vals[k])); }); }
  function path(w) { return 'saves/' + YEAR + w.split('|')[0] + '/' + hash(w); }
  var onHub = false, pulled = '', others = [], theirs = {}, halt = 0, timer = 0, busy = false;
  function can() { return window.HubLive && HubLive.db && Date.now() > halt; }
  function failed(e) { halt = Date.now() + (e && (e.status === 401 || e.status === 403) ? 600000 : 30000); throw e; }

  // send what changed for student w; vals = their keys and values
  function send(w, vals, leaving) {
    if (!w || w === '#owner' || !can()) return Promise.resolve();
    var s = slot(box(), w).s, ks = changed(vals, s); if (!ks.length) return Promise.resolve();
    // look first at what another device may have saved in the meantime (no time for that when the page is closing)
    var look = leaving ? Promise.resolve([]) : Promise.all(ks.map(function (k) { return HubLive.db('GET', path(w) + '/k/' + enc(k)); }));
    return look.then(function (now) {
    now.forEach(function (r, i) { var k = ks[i]; if (r && typeof r.v === 'string' && r.v !== vals[k] && !(s[k] && s[k].h === hash(r.v))) theirs[k] = theirs[k] ? join(k, r.v, theirs[k]) : r.v; });
    var t = Date.now(), body = { n: w.split('|')[1] }, h = {};
    ks.forEach(function (k) { var v = theirs[k] ? join(k, vals[k], theirs[k]) : vals[k]; body['k/' + enc(k)] = { t: t, v: v }; h[k] = { h: hash(vals[k]), t: t }; });   // the hash of what is on this device: a joined copy is then brought in by the hub
    return HubLive.db('PATCH', function (uid) { var d = HubLive.compact(w); if (d) body['d/' + uid] = d; return path(w); }, body, leaving && JSON.stringify(body).length < 60000).then(function () {
      var b = box(), o = slot(b, w); Object.keys(h).forEach(function (k) { o.s[k] = h[k]; });
      if (o.k) o.todo = changed(o.k, o.s).length > 0;
      set(S, b);
    });
    }).catch(failed);
  }
  function now() { var v = {}; mine().forEach(function (k) { v[k] = ls.getItem(k); }); return v; }
  // bring in what Firebase has for the signed-in student
  function pull() {
    var w = who(); if (!w || w === '#owner' || !can()) return Promise.resolve();
    return HubLive.db('GET', path(w)).then(function (d) {
      if (who() !== w || (ls.getItem('mathhub.active') || '') !== w) return;
      pulled = w; others = []; d = d || {};
      Object.keys(d.d || {}).forEach(function (uid) { try { others.push([uid, JSON.parse(d.d[uid])]); } catch (e) {} });
      var b = box(), s = slot(b, w).s, any = false, names = {};
      Object.keys(d.k || {}).forEach(function (e) {
        var k = dec(e), r = d.k[e], here = ls.getItem(k); if (!r || typeof r.v !== 'string' || NEVER.test(k) && !HUBKEYS[k]) return;
        if (!HUBKEYS[k] && !OLD.test(k)) names[k] = 1;
        if (here === r.v) { s[k] = { h: hash(here), t: r.t }; return; }
        var edited = here !== null && (!s[k] || s[k].h !== hash(here)), known = s[k] && s[k].h === hash(r.v);
        if (known) return;   // only this device changed it
        // an open app keeps its own progress in memory, so in an app only the hub record is joined now, the rest when sending
        if (!onHub && !HUBKEYS[k]) { theirs[k] = r.v; return; }
        var v = here === null ? r.v : edited ? join(k, here, r.v) : join(k, r.v, here);   // joined even then, so nothing is lost if two devices saved at the same moment
        s[k] = { h: hash(r.v), t: r.t }; ls.setItem(k, v); any = true;
      });
      if (Object.keys(names).length) set('mathhub.keys', Object.assign(noted(), names));
      set(S, b);
      dispatchEvent(new CustomEvent('hub:restored', { detail: { changed: any } }));
    }, failed);
  }
  function sync() {
    if (busy || !can()) return; busy = true;
    var w = who();
    settle();
    (pulled === w ? Promise.resolve() : pull()).then(function () { if (who() === w) return send(w, now()); }).then(function () {
      // others who used this device while it was offline
      var b = box(), q = Object.keys(b.who).filter(function (x) { return x !== w && b.who[x].todo && b.who[x].k; });
      return q.reduce(function (p, x) { return p.then(function () { var keep = theirs; theirs = {}; function back() { theirs = keep; } return send(x, b.who[x].k).then(back, function (e) { back(); throw e; }); }); }, Promise.resolve());
    }).catch(function () {}).then(function () { busy = false; });
  }
  function soon(ms) { clearTimeout(timer); timer = setTimeout(sync, ms); }

  window.HubSave = {
    // live.js calls this once it is ready; hub = true on a hub page
    ready: function (hub) {
      onHub = !!hub; soon(hub ? 0 : 1500);
      ['hub:solved', 'hub:test', 'hub:check'].forEach(function (n) { addEventListener(n, function () { soon(n === 'hub:check' ? 8000 : 2500); }); });
      setInterval(function () { if (document.visibilityState === 'visible') sync(); }, 60000);
      document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'hidden') { if (pulled && pulled === who()) send(pulled, now(), true).catch(function () {}); }
        else if (onHub) { pulled = ''; soon(300); }   // back on the hub: progress made elsewhere may be waiting
      });
      addEventListener('online', function () { halt = 0; soon(500); });
    },
    // the hub calls this right after a student signs in or out. move = true: the same student corrected the name or class
    changed: function (move) {
      pageWho = who();
      var was = ls.getItem('mathhub.active') || '';
      if (was && was !== '#owner' && was !== who()) send(was, now()).catch(function () {});
      others = []; theirs = {}; pulled = '';
      if (move && was && was !== '#owner' && pageWho && pageWho !== was && pageWho !== '#owner') {
        var b = box(), old = slot(b, pageWho).k; delete b.who[was]; b.who[pageWho] = { s: {}, k: null, at: 0 };
        if (old) Object.keys(old).forEach(function (k) { var here = ls.getItem(k); ls.setItem(k, here === null ? old[k] : join(k, here, old[k])); });
        set(S, b); ls.setItem('mathhub.active', pageWho);
        if (window.HubLive) HubLive.move(was, pageWho);
      }
      settle(); soon(0);
    },
    // practice done on the student's other devices, for the assigned units on the hub
    others: function (app, uid) { return pulled === who() ? others.filter(function (o) { return o[0] !== uid; }).map(function (o) { return o[1][app]; }) : []; }
  };

  settle();

  // A page left open while another student signs in, in another tab: it still holds the first student's progress,
  // so it may not save any more, and it opens afresh.
  var pageWho = who();
  function stale() { return who() !== pageWho; }
  function fresh() { if (stale() && !/\/teacher\//.test(location.pathname)) location.reload(); }
  addEventListener('storage', function (e) { if (e.key === 'mathhub.active' || e.key === 'mathhub.profile' || e.key === null) setTimeout(fresh, 50); });
  addEventListener('pageshow', fresh);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') fresh(); });

  // notice the names new apps use
  if (/\/(emath-apps|amath-apps\/amath)\/[^\/]+\/(index\.html)?$/.test(location.pathname) && !/\/(calculator|diagram-maker|battles|teacher)\//.test(location.pathname)) {
    var put = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (this === ls && (HUBKEYS[k] || !NEVER.test(k)) && stale()) return;
      if (this === ls && !NEVER.test(k) && !OLD.test(k)) { var n = noted(); if (!n[k]) { n[k] = 1; put.call(ls, 'mathhub.keys', JSON.stringify(n)); } }
      return put.apply(this, arguments);
    };
  }
})();
