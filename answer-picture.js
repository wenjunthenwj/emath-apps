/* Answer pictures: when a question (or a part) is done, the app shows what the answer looks like.
   Loaded by progress.js in every app (the same file is in emath-apps and amath-apps).

   Every function returns an HTML string for a <figure class="hub-pic">. The app puts it in the
   working or in the "done" box of a FINISHED part only, so that it never gives an answer away.

   HubPic.graph(o)    curves, lines, points, shading, polygons, lengths, angles, arrows
   HubPic.numline(o)  a number line with rays, segments and whole-number dots
   HubPic.dots(o)     a dot diagram with mean / median / mode markers
   HubPic.show(fn)    runs fn and returns '' if it fails, so a picture can never break a question
   HubPic.num(x,dp), HubPic.frac(x)   a number for a label (real minus sign; stacked fraction)

   Labels inside a picture are plain text with a small notation: single letters are set in italics
   (a letter after a number and a space is a unit, so it stays upright), x^2 or x^{-1} raises a power,
   {3|4} stacks a fraction, \r{x + 1} is a square root and \c{x} a cube root, "P(...)" is as typed, \text between " " marks stays upright.
   title, note and curve labels are HTML from the app, already typeset by the app. */
(function () {
  'use strict';
  if (window.HubPic) return;
  var COL = { blue: '#0b6fa4', orange: '#c2410c', green: '#15803d', purple: '#6b3fd4', grey: '#64748b', red: '#b91c1c', ink: '#1b2440' };
  var ORDER = ['blue', 'orange', 'purple', 'green'];
  function col(c, i) { return COL[c] || c || COL[ORDER[(i || 0) % 4]]; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function n1(x) { return (Math.round(x * 10) / 10).toString(); }
  function num(x, dp) { var s = String(+(+x).toFixed(dp == null ? 2 : dp)); if (s === '-0') s = '0'; return s.replace('-', '−'); }
  function frac(x) {
    if (Math.abs(x - Math.round(x)) < 1e-9) return num(x, 0);
    for (var d = 2; d <= 60; d++) { var n = x * d; if (Math.abs(n - Math.round(n)) < 1e-7) return (n < 0 ? '−' : '') + '{' + Math.abs(Math.round(n)) + '|' + d + '}'; }
    return num(x, 2);
  }

  /* ---------- labels ---------- */
  var SERIF = '"KaTeX_Main","STIX Two Text","Cambria Math",Georgia,"Times New Roman",serif';
  function chw(c) { return /[.,()|:;'il ]/.test(c) ? 0.3 : /[rstfj]/.test(c) ? 0.37 : /[πΣ=+−<>≤≥≈×°%θ]/.test(c) ? 0.62 : /[MW]/.test(c) ? 0.92 : /[A-Z]/.test(c) ? 0.7 : /[mw]/.test(c) ? 0.8 : 0.5; }
  function runs(t) {     // [{t, it, sup, fr:[n,d]}]
    var out = [], i = 0, prev = '';
    t = String(t).replace(/-(?=[\d.{])/g, '−');
    while (i < t.length) {
      var c = t[i], m;
      if ((m = /^\{([^|{}]*)\|([^{}]*)\}/.exec(t.slice(i)))) { out.push({ fr: [m[1], m[2]] }); i += m[0].length; prev = '0'; continue; }
      if ((m = /^\\([rc])\{([^{}]*)\}/.exec(t.slice(i)))) { out.push({ rt: m[2], cube: m[1] === 'c' }); i += m[0].length; prev = '0'; continue; }
      if (c === '"') { var e = t.indexOf('"', i + 1); if (e > 0) { out.push({ t: t.slice(i + 1, e) }); i = e + 1; prev = 'a'; continue; } }
      if (c === '^' && (m = /^\^(?:\{([^}]*)\}|(.))/.exec(t.slice(i)))) { out.push({ t: m[1] || m[2], sup: 1 }); i += m[0].length; prev = '0'; continue; }
      if ((m = /^[A-Za-z]+/.exec(t.slice(i)))) {
        var unit = /\d ?$/.test(t.slice(0, i)) && / $/.test(t.slice(0, i));
        out.push({ t: m[0], it: m[0].length === 1 && !unit }); i += m[0].length; prev = 'a'; continue;
      }
      if ('θαβ'.indexOf(c) >= 0) { out.push({ t: c, it: 1 }); i++; continue; }
      var l = out[out.length - 1]; if (l && l.t && !l.it && !l.sup && l.pl) l.t += c; else out.push({ t: c, pl: 1 }); i++;
    }
    return out;
  }
  function wid(s, k) { var w = 0; for (var i = 0; i < s.length; i++) w += chw(s[i]) * k; return w; }
  function measure(t, k) {
    var w = 0, tall = false;
    runs(t).forEach(function (r) { if (r.fr) { tall = true; w += Math.max(wid(r.fr[0], k * 0.8), wid(r.fr[1], k * 0.8)) + 5; } else if (r.rt) w += measure(r.rt, k).w + k * 0.75; else w += wid(r.t, r.sup ? k * 0.72 : k); });
    return { w: w, h: tall ? k * 1.9 : k * 1.15 };
  }
  function label(x, y, t, k, fill, anchor) {   // x, y: middle of the label
    var M = measure(t, k), left = anchor === 'start' ? x : anchor === 'end' ? x - M.w : x - M.w / 2, s = '';
    var cur = left, base = y + k * 0.34, st = 'font-family=\'' + SERIF + '\' fill="' + (fill || COL.ink) + '"';
    var back = '', halo = ' stroke="#fff" stroke-width="4" stroke-linejoin="round"';   // white edge, drawn first so that it never covers the letter beside it
    runs(t).forEach(function (r) {
      if (r.fr) {
        var f = k * 0.8, a = wid(r.fr[0], f), b = wid(r.fr[1], f), W = Math.max(a, b) + 3, mid = cur + 1 + W / 2;
        s += '<rect x="' + n1(cur) + '" y="' + n1(y - k * 0.95) + '" width="' + n1(W + 2) + '" height="' + n1(k * 1.9) + '" fill="#fff" opacity=".85"/>';
        [[r.fr[0], y - k * 0.2], [r.fr[1], y + k * 0.78]].forEach(function (q) { s += '<text x="' + n1(mid) + '" y="' + n1(q[1]) + '" font-size="' + n1(f) + '" text-anchor="middle" ' + st + (/^[a-zθ]$/.test(q[0]) ? ' font-style="italic"' : '') + '>' + esc(q[0]) + '</text>'; });
        s += '<path d="M' + n1(cur + 1) + ' ' + n1(y) + 'h' + n1(W) + '" stroke="' + (fill || COL.ink) + '" stroke-width="1.2"/>'; cur += W + 2;
      } else if (r.rt) {
        var rw = measure(r.rt, k).w, ry = y - k * 0.62, rc = fill || COL.ink;
        s += '<path d="M' + n1(cur + 1) + ' ' + n1(y + 1) + 'l' + n1(k * 0.14) + ' ' + n1(-k * 0.08) + 'L' + n1(cur + k * 0.34) + ' ' + n1(base + 2) + 'L' + n1(cur + k * 0.56) + ' ' + n1(ry) + 'H' + n1(cur + k * 0.66 + rw) + '" fill="none" stroke="' + rc + '" stroke-width="1.4" stroke-linejoin="round"/>';
        if (r.cube) s += '<text x="' + n1(cur + 1) + '" y="' + n1(y - k * 0.12) + '" font-size="' + n1(k * 0.55) + '" ' + st + '>3</text>';
        s += label(cur + k * 0.6, y, r.rt, k, fill, 'start'); cur += rw + k * 0.75;
      } else {
        var z = r.sup ? k * 0.72 : k, w = wid(r.t, z);
        var tx = '<text x="' + n1(cur) + '" y="' + n1(r.sup ? base - k * 0.38 : base) + '" font-size="' + n1(z) + '" textLength="' + n1(w) + '" lengthAdjust="spacing" xml:space="preserve" ' + st + (r.it ? ' font-style="italic"' : ''), te = '>' + esc(r.t) + '</text>'; back += tx + halo + te; s += tx + te; cur += w;
      }
    });
    return back + s;
  }

  /* ---------- frame ---------- */
  function css() {
    if (document.getElementById('hubPicCss')) return;
    var s = document.createElement('style'); s.id = 'hubPicCss';
    s.textContent = '.hub-pic{box-sizing:border-box;margin:14px 0 4px;padding:12px 14px;border:1.5px solid #b9d9ea;border-radius:14px;background:#fff;color:#1b2440;text-align:left;min-width:0;max-width:100%;overflow:hidden}' +
      '.hub-pic .hp-t{margin:0 0 8px;font-weight:700;font-size:16px;line-height:1.45;color:#0b5f8a}' +
      '.hub-pic svg.hp-svg{display:block;width:100%;height:auto;margin:0 auto}' +
      '.hub-pic .hp-k{display:flex;flex-wrap:wrap;gap:6px 18px;margin:8px 0 0;padding:0;font-size:16px;line-height:1.5}' +
      '.hub-pic .hp-k span.hp-i{display:inline-flex;align-items:center;gap:8px}.hub-pic .hp-i>i{display:inline-block;flex:none;width:24px;height:0;border-top:3.5px solid;border-radius:2px}' +
      '.hub-pic .hp-n{margin:8px 0 0;font-size:16px;line-height:1.6;color:#1b2440}' +
      '.paper:has(.hub-pic){position:static!important;max-height:none!important;overflow:visible!important}' +   // the question card must not cut a finished picture off
      '@media(max-width:560px){.hub-pic{padding:10px 8px}}';
    (document.head || document.documentElement).appendChild(s);
  }
  function figure(svg, o, keys) {
    css();
    return '<figure class="hub-pic"><p class="hp-t">' + (o.title || 'See it') + '</p>' + svg +
      (keys && keys.length ? '<div class="hp-k">' + keys.map(function (k) { return '<span class="hp-i"><i style="border-color:' + k.c + ';' + (k.dash ? 'border-top-style:dashed' : '') + '"></i><span>' + k.h + '</span></span>'; }).join('') + '</div>' : '') +
      (o.note ? '<p class="hp-n">' + o.note + '</p>' : '') + '</figure>';
  }
  function svgTag(W, H, inner, o) { return '<svg class="hp-svg" viewBox="0 0 ' + W + ' ' + H + '" style="max-width:' + Math.round(W * 1.15) + 'px" role="img" aria-label="' + esc(o.aria || 'Picture of the answer') + '">' + inner + '</svg>'; }
  function step(range, want) { var r = range / want, p = Math.pow(10, Math.floor(Math.log10(r))); return [1, 2, 5, 10].map(function (m) { return m * p; }).filter(function (m) { return m >= r * 0.999; })[0]; }

  /* ---------- graph ----------
     o.x, o.y        [min, max]; worked out from the points when left out
     o.curves        [{f, label, color, dash, a, b}]
     o.pts           [{x, y, label, color, open, cross}]
     o.lines         [{x} or {y}, label, color, dash]          full-width guide lines
     o.segs          [{a:[x,y], b:[x,y], color, dash, arrow, label, width, ticks}]
     o.polys         [{p:[[x,y]..], fill, color}]
     o.shade         [{f, g, a, b, color}]                     between two curves (g defaults to the x-axis)
     o.bands         [{a, b, color, label}]                    part of the x-axis, drawn thick
     o.arcs          [{at:[x,y], from, to, label, r, right}]   angles in degrees, anticlockwise
     o.texts         [{x, y, t, color, k: size, anchor}]
     o.axes          false for a plain figure;  o.equal: same scale both ways
     o.xl, o.yl      axis names;  o.pi: x in multiples of π;  o.deg: x in degrees */
  function graph(o) {
    var W = o.w || 480, H = o.h || 320, axes = o.axes !== false;
    var L = axes ? 34 : 30, R = axes ? 26 : 30, T = axes ? 24 : 26, B = axes ? 28 : 26;
    var curves = o.curves || [], pts = o.pts || [], segs = o.segs || [], polys = o.polys || [];
    var xs = pts.map(function (p) { return p.x; }), ys = pts.map(function (p) { return p.y; });
    segs.forEach(function (s) { xs.push(s.a[0], s.b[0]); ys.push(s.a[1], s.b[1]); });
    polys.forEach(function (p) { p.p.forEach(function (q) { xs.push(q[0]); ys.push(q[1]); }); });
    (o.texts || []).forEach(function (t) { xs.push(t.x); ys.push(t.y); });
    (o.lines || []).forEach(function (l) { if (l.x != null) xs.push(l.x); else ys.push(l.y); });
    if (axes) { xs.push(0); if (!o.y0off) ys.push(0); }
    function span(v, pad) { var a = Math.min.apply(0, v), b = Math.max.apply(0, v); if (b - a < 1e-9) { a -= 1; b += 1; } var d = (b - a) * pad; return [a - d, b + d]; }
    var X = o.x ? o.x.slice() : span(xs, axes ? 0.22 : 0.04), Y;
    if (o.y) Y = o.y.slice(); else {
      Y = span(ys, axes ? 0.2 : 0.04);
      if (o.fit !== false && axes) {   // let the curve show itself, without squashing the points
        var cy = []; curves.forEach(function (c) { for (var i = 0; i <= 60; i++) { var x = X[0] + (X[1] - X[0]) * i / 60, v = c.f(x); if (isFinite(v) && !(c.a != null && x < c.a) && !(c.b != null && x > c.b)) cy.push(v); } });
        if (cy.length) { var lo = Math.min.apply(0, cy), hi = Math.max.apply(0, cy), d = Math.max(Y[1] - Y[0], 1e-6); if (ys.length < 2 || Y[1] - Y[0] < 1e-6) d = hi - lo; Y = [Math.max(Math.min(lo, Y[0]), Y[0] - d * 0.35), Math.min(Math.max(hi, Y[1]), Y[1] + d * 0.35)]; }
      }
    }
    if (axes) [X, Y].forEach(function (Z, zi) {   // the axes are drawn where they really are: bring 0 into view when it is near
      if (zi && o.y0off) return; var d = Z[1] - Z[0]; if (Z[0] > 0 && Z[0] < d * 1.5) Z[0] = -d * 0.06; else if (Z[1] < 0 && -Z[1] < d * 1.5) Z[1] = d * 0.06;
    });
    if (!axes) {   // room for the labels of upright sides at the left and right edges
      var xl0 = Math.min.apply(0, xs), xr0 = Math.max.apply(0, xs), near = (xr0 - xl0) * 0.05;
      segs.forEach(function (s) {
        if (!s.label || Math.abs(s.a[0] - s.b[0]) > Math.abs(s.a[1] - s.b[1])) return; var m = (s.a[0] + s.b[0]) / 2, w = Math.min(130, measure(s.label, 15).w + 14);
        if (m > xr0 - near) R = Math.max(R, w); if (m < xl0 + near) L = Math.max(L, w);
      });
    }
    if (o.equal || !axes) {
      var sx = (X[1] - X[0]) / (W - L - R), sy = (Y[1] - Y[0]) / (H - T - B), k0 = Math.max(sx, sy);
      if (!axes) { H = Math.min(H, Math.max(110, Math.ceil((Y[1] - Y[0]) / k0 + T + B))); sy = (Y[1] - Y[0]) / (H - T - B); k0 = Math.max(sx, sy); }
      var cx = (X[0] + X[1]) / 2, cyy = (Y[0] + Y[1]) / 2, hw = k0 * (W - L - R) / 2, hh = k0 * (H - T - B) / 2; X = [cx - hw, cx + hw]; Y = [cyy - hh, cyy + hh];
    }
    function PX(x) { return L + (x - X[0]) / (X[1] - X[0]) * (W - L - R); }
    function PY(y) { return H - B - (y - Y[0]) / (Y[1] - Y[0]) * (H - T - B); }
    var s = '', id = 'hp' + Math.random().toString(36).slice(2, 8), busy = [], placed = [];
    s += '<defs><clipPath id="' + id + '"><rect x="' + L + '" y="' + T + '" width="' + (W - L - R) + '" height="' + (H - T - B) + '"/></clipPath></defs>';
    function arrow(x1, y1, x2, y2, c, w) { var a = Math.atan2(y2 - y1, x2 - x1), z = 6 + w * 1.6; return '<path d="M' + n1(x2) + ' ' + n1(y2) + 'L' + n1(x2 - z * Math.cos(a - 0.42)) + ' ' + n1(y2 - z * Math.sin(a - 0.42)) + 'L' + n1(x2 - z * Math.cos(a + 0.42)) + ' ' + n1(y2 - z * Math.sin(a + 0.42)) + 'Z" fill="' + c + '"/>'; }
    var offX = X[0] > 0 || X[1] < 0, offY = Y[0] > 0 || Y[1] < 0;
    var ax0 = Math.min(Math.max(PX(0), L), W - R), ay0 = Math.min(Math.max(PY(0), T), H - B);
    if (axes) {
      var dx = o.pi ? Math.PI * (X[1] - X[0] > 9 ? 1 : 0.5) : o.deg ? (X[1] - X[0] > 200 ? 90 : 30) : (o.dx || step(X[1] - X[0], 9)), dy = o.dy || step(Y[1] - Y[0], 7), g = '', t = '', i, v;
      for (i = Math.ceil(X[0] / dx - 1e-9); i * dx <= X[1] + 1e-9; i++) {
        v = i * dx; g += 'M' + n1(PX(v)) + ' ' + T + 'V' + (H - B); if (!i) continue;
        var tl = o.pi ? (dx > 3 ? (i === 1 ? '' : i === -1 ? '−' : num(i, 0)) + 'π' : i % 2 ? (i < 0 ? '−' : '') + '{' + (Math.abs(i) === 1 ? '' : Math.abs(i)) + 'π|2}' : (i === 2 ? '' : i === -2 ? '−' : num(i / 2, 0)) + 'π') : num(v, 6) + (o.deg ? '°' : '');
        t += label(PX(v), ay0 + (o.pi ? 15 : 13), tl, 12, COL.grey); placed.push([PX(v) - 9, ay0 + 5, PX(v) + 9, ay0 + 20]);
      }
      for (i = Math.ceil(Y[0] / dy - 1e-9); i * dy <= Y[1] + 1e-9; i++) { v = i * dy; g += 'M' + L + ' ' + n1(PY(v)) + 'H' + (W - R); if (!i) continue; if (ax0 - L < 24 && ax0 > L + 1) t += label(ax0 + 6, PY(v), num(v, 6), 12, COL.grey, 'start'); else t += label(ax0 - 6, PY(v), num(v, 6), 12, COL.grey, 'end'); placed.push([ax0 - 28, PY(v) - 7, ax0 - 4, PY(v) + 7]); }
      s += '<path d="' + g + '" stroke="#e3eaf2" stroke-width="1" fill="none"/>';
      s += '<path d="M' + (L - 6) + ' ' + n1(ay0) + 'H' + (W - R + 8) + 'M' + n1(ax0) + ' ' + (H - B + 6) + 'V' + (T - 8) + '" stroke="#334155" stroke-width="1.6" fill="none"/>' + arrow(0, ay0, W - R + 12, ay0, '#334155', 1) + arrow(ax0, T, ax0, T - 12, '#334155', 1);
      // a zigzag near the corner: this scale does not start from 0
      if (offY) s += '<path d="M' + n1(ax0) + ' ' + (H - B - 5) + 'l-6 -4l12 -7l-6 -4" fill="none" stroke="#fff" stroke-width="6"/><path d="M' + n1(ax0) + ' ' + (H - B) + 'v-5l-6 -4l12 -7l-6 -4v-4" fill="none" stroke="#334155" stroke-width="1.6"/>';
      if (offX) s += '<path d="M' + (L + 5) + ' ' + n1(ay0) + 'l4 -6l7 12l4 -6" fill="none" stroke="#fff" stroke-width="6"/><path d="M' + L + ' ' + n1(ay0) + 'h5l4 -6l7 12l4 -6h4" fill="none" stroke="#334155" stroke-width="1.6"/>';
      s += (measure(o.xl || 'x', 15).w > 13 ? label(W - 1, ay0 - 15, o.xl, 15, COL.ink, 'end') : label(W - 7, ay0 - 1, o.xl || 'x', 15)) + label(ax0 + 10, 9, o.yl || 'y', 15, COL.ink, 'start') + (X[0] <= 0 && Y[0] <= 0 ? label(ax0 - 8, ay0 + 12, 'O', 12, COL.grey) : '');
      s += t;
    }
    // shading and polygons
    (o.shade || []).forEach(function (q, qi) {
      var d = '', N = 80, j, x, y, back = '';
      for (j = 0; j <= N; j++) { x = q.a + (q.b - q.a) * j / N; d += (j ? 'L' : 'M') + n1(PX(x)) + ' ' + n1(PY(q.f(x))); }
      for (j = N; j >= 0; j--) { x = q.a + (q.b - q.a) * j / N; y = q.g ? q.g(x) : 0; back += 'L' + n1(PX(x)) + ' ' + n1(PY(y)); }
      s += '<path clip-path="url(#' + id + ')" d="' + d + back + 'Z" fill="' + col(q.color || 'green', qi) + '" opacity=".2"/>';
    });
    polys.forEach(function (p, pi) { s += '<path d="M' + p.p.map(function (q) { return n1(PX(q[0])) + ' ' + n1(PY(q[1])); }).join('L') + 'Z" fill="' + (p.fill === false ? 'none' : col(p.fill || 'blue', pi)) + '" fill-opacity="' + (p.o || 0.14) + '" stroke="' + col(p.color || 'blue', pi) + '" stroke-width="2.2" stroke-linejoin="round"/>'; });
    // guide lines
    (o.lines || []).forEach(function (l) {
      var c = col(l.color || 'grey'), v = l.x != null; s += '<path d="' + (v ? 'M' + n1(PX(l.x)) + ' ' + T + 'V' + (H - B) : 'M' + L + ' ' + n1(PY(l.y)) + 'H' + (W - R)) + '" stroke="' + c + '" stroke-width="2" stroke-dasharray="7 5" fill="none"/>';
      if (l.label && !v) { var lm = measure(l.label, 15); placed.push([W - R - 4 - lm.w, PY(l.y) - 20, W - R - 4, PY(l.y) - 2]); }
      if (v) for (var q = T; q < H - B; q += 8) busy.push([PX(l.x), q]); else for (q = L; q < W - R; q += 8) busy.push([q, PY(l.y)]);
    });
    // curves
    var keys = [];
    curves.forEach(function (c, ci) {
      var d = '', pen = false, last = null, N = 400, C = col(c.color, ci), a = Math.max(X[0], c.a == null ? -1e99 : c.a), b = Math.min(X[1], c.b == null ? 1e99 : c.b), hh = Y[1] - Y[0];
      var inV = function (v) { return isFinite(v) && v <= Y[1] + hh * 3 && v >= Y[0] - hh * 3; }, px = null;
      var pt = function (x, y) { d += (pen ? 'L' : 'M') + n1(PX(x)) + ' ' + n1(PY(y)); pen = true; };
      var edge = function (g, z, ok) { for (var q = 0; q < 40; q++) { var m = (g + z) / 2; if (ok(m)) g = m; else z = m; } return g; };   // last good x between g (good) and z (not)
      for (var j = 0; j <= N; j++) {
        var x = a + (b - a) * j / N, y = c.f(x), ok = inV(y), e1, e2;
        if (!ok) { if (px != null) { e1 = edge(px, x, function (t) { return inV(c.f(t)); }); pt(e1, c.f(e1)); } pen = false; last = px = null; continue; }
        if (px == null && j) { e1 = edge(x, x - (b - a) / N, function (t) { return inV(c.f(t)); }); pt(e1, c.f(e1)); }
        else if (px != null && Math.abs(y - last) > hh * 1.5 && (y > Y[1] || y < Y[0] || last > Y[1] || last < Y[0]) && y * last < 0) {   // an asymptote, not a curve
          e1 = last; e2 = edge(px, x, function (t) { return c.f(t) * e1 > 0; }); pt(e2, Math.max(Y[0] - hh, Math.min(Y[1] + hh, c.f(e2)))); pen = false;
          e2 = edge(x, px, function (t) { return c.f(t) * y > 0; }); pt(e2, Math.max(Y[0] - hh, Math.min(Y[1] + hh, c.f(e2))));
        }
        pt(x, y); last = y; px = x; if (j % 2 === 0 && y <= Y[1] && y >= Y[0]) busy.push([PX(x), PY(y)]);
      }
      s += '<path clip-path="url(#' + id + ')" d="' + d + '" fill="none" stroke="' + C + '" stroke-width="' + (c.width || 3) + '" stroke-linejoin="round"' + (c.dash ? ' stroke-dasharray="8 5"' : '') + '/>';
      if (c.label) keys.push({ c: C, h: c.label, dash: c.dash });
    });
    (o.bands || []).forEach(function (b) {
      var a = Math.max(b.a == null ? -1e99 : b.a, X[0]), z = Math.min(b.b == null ? 1e99 : b.b, X[1]), c = col(b.color || 'green'); if (z <= a) return;
      s += '<path d="M' + n1(PX(a)) + ' ' + n1(ay0) + 'H' + n1(PX(z)) + '" stroke="' + c + '" stroke-width="7" opacity=".75" fill="none"/>'; if (b.label) keys.push({ c: c, h: b.label });
    });
    segs.forEach(function (q, qi) {
      var x1 = PX(q.a[0]), y1 = PY(q.a[1]), x2 = PX(q.b[0]), y2 = PY(q.b[1]), c = col(q.color || 'ink', qi), w = q.width || 2.4, len = Math.hypot(x2 - x1, y2 - y1) || 1, k = q.arrow ? Math.max(0, 1 - (w * 1.6 + 3) / len) : 1;
      s += '<path d="M' + n1(x1) + ' ' + n1(y1) + 'L' + n1(x1 + (x2 - x1) * k) + ' ' + n1(y1 + (y2 - y1) * k) + '" stroke="' + c + '" stroke-width="' + w + '" fill="none"' + (q.dash ? ' stroke-dasharray="6 5"' : '') + '/>' + (q.arrow ? arrow(x1, y1, x2, y2, c, w) : '');
      for (var j = 0; j <= 20; j++) busy.push([x1 + (x2 - x1) * j / 20, y1 + (y2 - y1) * j / 20]);
      if (q.key) keys.push({ c: c, h: q.key, dash: q.dash });
    });
    (o.arcs || []).forEach(function (a) {
      var x = PX(a.at[0]), y = PY(a.at[1]), r = a.r || 30, c = col(a.color || 'orange'), f = a.from * Math.PI / 180, t = a.to * Math.PI / 180;
      if (a.right) { var z = 13, p1 = [x + z * Math.cos(f), y - z * Math.sin(f)], p3 = [x + z * Math.cos(t), y - z * Math.sin(t)]; s += '<path d="M' + n1(p1[0]) + ' ' + n1(p1[1]) + 'L' + n1(p1[0] + p3[0] - x) + ' ' + n1(p1[1] + p3[1] - y) + 'L' + n1(p3[0]) + ' ' + n1(p3[1]) + '" fill="none" stroke="' + c + '" stroke-width="2"/>'; }
      else s += '<path d="M' + n1(x) + ' ' + n1(y) + 'L' + n1(x + r * Math.cos(f)) + ' ' + n1(y - r * Math.sin(f)) + 'A' + r + ' ' + r + ' 0 ' + (a.to - a.from > 180 ? 1 : 0) + ' 0 ' + n1(x + r * Math.cos(t)) + ' ' + n1(y - r * Math.sin(t)) + 'Z" fill="' + c + '" fill-opacity=".18" stroke="' + c + '" stroke-width="2"/>';
      if (a.label) { var m = (f + t) / 2, rr = r + 8 + measure(a.label, 15).w * 0.55 * Math.abs(Math.cos(m)) + 6; s += label(x + rr * Math.cos(m), y - rr * Math.sin(m), a.label, 15, c); placed.push([x + rr * Math.cos(m) - 16, y - rr * Math.sin(m) - 10, x + rr * Math.cos(m) + 16, y - rr * Math.sin(m) + 10]); }
    });
    // points, then labels where they cover the least
    pts.forEach(function (p, pi) {
      var c = col(p.color || 'orange', pi), x = PX(p.x), y = PY(p.y);
      if (p.cross) s += '<path d="M' + n1(x - 6) + ' ' + n1(y - 6) + 'l12 12m0 -12l-12 12" stroke="' + c + '" stroke-width="3" fill="none"/>';
      else if (!p.none) s += '<circle cx="' + n1(x) + '" cy="' + n1(y) + '" r="5.5" fill="' + (p.open ? '#fff' : c) + '" stroke="' + (p.open ? c : '#fff') + '" stroke-width="' + (p.open ? 2.6 : 1.5) + '"/>';
      placed.push([x - 6, y - 6, x + 6, y + 6]);
    });
    function put(x, y, t, c, gap, k) {
      var M = measure(t, k || 15), best = null, bs = 1e9, G = gap || 9;
      [G, G + 10, G + 22].forEach(function (g, gi) {
        [[0, -1], [1, -1], [-1, -1], [1, 0], [-1, 0], [0, 1], [1, 1], [-1, 1]].forEach(function (d, di) {
          var cx = x + d[0] * (g * (d[1] ? 0.6 : 1) + M.w / 2), cy = y + d[1] * (g + M.h / 2), b = [cx - M.w / 2 - 2, cy - M.h / 2, cx + M.w / 2 + 2, cy + M.h / 2], sc = di * 0.15 + gi * 3;
          if (b[0] < 2 || b[2] > W - 2 || b[1] < 2 || b[3] > H - 2) sc += 400;
          busy.forEach(function (q) { if (q[0] > b[0] && q[0] < b[2] && q[1] > b[1] && q[1] < b[3]) sc += 2; });
          placed.forEach(function (q) { if (q[0] < b[2] && q[2] > b[0] && q[1] < b[3] && q[3] > b[1]) sc += 14; });
          if (axes && ((ay0 > b[1] && ay0 < b[3]) || (ax0 > b[0] && ax0 < b[2]))) sc += 5;
          if (sc < bs) { bs = sc; best = [cx, cy, b]; }
        });
      });
      placed.push(best[2]); s += label(best[0], best[1], t, k || 15, c);
    }
    pts.forEach(function (p, pi) { if (p.label) put(PX(p.x), PY(p.y), p.label, col(p.color || 'orange', pi)); });
    segs.forEach(function (q, qi) {
      if (!q.label) return; var x1 = PX(q.a[0]), y1 = PY(q.a[1]), x2 = PX(q.b[0]), y2 = PY(q.b[1]), l = Math.hypot(x2 - x1, y2 - y1) || 1, M = measure(q.label, 15), nx = (y2 - y1) / l, ny = -(x2 - x1) / l;
      var d = 7 + Math.abs(nx) * M.w / 2 + Math.abs(ny) * M.h / 2, sd = q.side || 0, mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
      if (!sd) { var sc = [1, -1].map(function (z) { var c0 = mx + nx * d * z, c1 = my + ny * d * z, n = 0; busy.forEach(function (b) { if (Math.abs(b[0] - c0) < M.w / 2 && Math.abs(b[1] - c1) < M.h / 2) n++; }); placed.forEach(function (b) { if (b[0] < c0 + M.w / 2 && b[2] > c0 - M.w / 2 && b[1] < c1 + M.h / 2 && b[3] > c1 - M.h / 2) n += 8; }); if (c0 - M.w / 2 < 0 || c0 + M.w / 2 > W || c1 < 8 || c1 > H - 8) n += 50; return n; }); sd = sc[0] <= sc[1] ? 1 : -1; }
      mx = Math.min(Math.max(mx + nx * d * sd, M.w / 2 + 3), W - M.w / 2 - 3) - nx * d * sd;
      s += label(mx + nx * d * sd, my + ny * d * sd, q.label, 15, col(q.color || 'ink', qi)); placed.push([mx + nx * d * sd - M.w / 2, my + ny * d * sd - M.h / 2, mx + nx * d * sd + M.w / 2, my + ny * d * sd + M.h / 2]);
    });
    (o.lines || []).forEach(function (l) { if (!l.label) return; var M = measure(l.label, 15); if (l.x != null) s += label(Math.min(Math.max(PX(l.x) + 7, 2), W - M.w - 2), H - B - 10, l.label, 15, col(l.color || 'grey'), 'start'); else s += label(W - R - 4, PY(l.y) - 11, l.label, 15, col(l.color || 'grey'), 'end'); });
    (o.texts || []).forEach(function (t) { s += label(PX(t.x), PY(t.y), t.t, t.k || 15, col(t.color || 'ink'), t.anchor); });
    return figure(svgTag(W, H, s, o), o, keys);
  }

  /* ---------- number line ----------
     o.from, o.to; o.rows [{a, b, ac, bc, color, label}] (null end = goes on; ac/bc: end included); o.marks [{x, label}]; o.ring: a number on the line to put a ring around; o.whole: dots on the whole numbers that work, {a, b} */
  function numline(o) {
    var rows = o.rows || [], W = 480, up = 0, mk = [], H, y, a = o.from, b = o.to, d = o.step || Math.max(1, step(b - a, 12)), s = '', keys = [];
    function X(v) { return 26 + (v - a) / (b - a) * (W - 52); }
    // labels of marks that are close together are stacked, each with a line down to its mark
    (o.marks || []).slice().sort(function (p, q) { return p.x - q.x; }).forEach(function (m) {
      var hw = measure(m.label, 15).w / 2 + 4, k = 0, hit = function (q) { return q.k === k && Math.abs(q.p - X(m.x)) < q.hw + hw; };
      while (mk.some(hit)) k++; mk.push({ x: m.x, p: X(m.x), hw: hw, k: k, label: m.label }); up = Math.max(up, k);
    });
    H = 74 + rows.length * 30 + up * 19 + (rows.length && mk.length ? 18 : 0); y = H - 34;
    var lift = up * 19 + (rows.length && mk.length ? 18 : 0);
    s += '<path d="M8 ' + y + 'H' + (W - 8) + '" stroke="#334155" stroke-width="1.8"/><path d="M' + (W - 4) + ' ' + y + 'l-9 -5v10zM4 ' + y + 'l9 -5v10z" fill="#334155"/>';
    for (var i = Math.ceil(a / d - 1e-9); i * d <= b + 1e-9; i++) s += '<path d="M' + n1(X(i * d)) + ' ' + (y - 5) + 'v10" stroke="#334155" stroke-width="1.5"/>' + label(X(i * d), y + 18, num(i * d, 4), 14, COL.grey);
    if (o.whole) for (i = Math.ceil(Math.max(a, o.whole.a) - 1e-9); i <= Math.min(b, o.whole.b) + 1e-9; i += (o.whole.step || 1)) s += '<circle cx="' + n1(X(i)) + '" cy="' + y + '" r="5" fill="' + COL.green + '"/>';
    rows.forEach(function (r, k) {
      var c = col(r.color, k), h = y - 26 - k * 30 - lift, x1 = r.a == null ? 12 : X(r.a), x2 = r.b == null ? W - 12 : X(r.b);
      s += '<path d="M' + n1(x1) + ' ' + h + 'H' + n1(x2) + '" stroke="' + c + '" stroke-width="4"/>';
      if (r.a == null) s += '<path d="M8 ' + h + 'l12 -7v14z" fill="' + c + '"/>'; if (r.b == null) s += '<path d="M' + (W - 8) + ' ' + h + 'l-12 -7v14z" fill="' + c + '"/>';
      [[r.a, r.ac], [r.b, r.bc]].forEach(function (e) { if (e[0] == null) return; s += '<path d="M' + n1(X(e[0])) + ' ' + h + 'V' + y + '" stroke="' + c + '" stroke-width="1.5" stroke-dasharray="3 3"/><circle cx="' + n1(X(e[0])) + '" cy="' + h + '" r="6" fill="' + (e[1] ? c : '#fff') + '" stroke="' + c + '" stroke-width="2.6"/>'; });
      if (r.label) keys.push({ c: c, h: r.label });
    });
    if (o.ring != null) s += '<rect x="' + n1(X(o.ring) - 14) + '" y="' + (y + 7) + '" width="28" height="22" rx="11" fill="none" stroke="' + COL.orange + '" stroke-width="2.6"/>';
    mk.forEach(function (m) { s += '<path d="M' + n1(m.p) + ' ' + (y - 9 - m.k * 19) + 'V' + (y + 9) + '" stroke="' + COL.orange + '" stroke-width="' + (m.k ? 1.6 : 3) + '"/>' + (m.k ? '<path d="M' + n1(m.p) + ' ' + (y - 9) + 'v18" stroke="' + COL.orange + '" stroke-width="3"/>' : ''); });
    mk.forEach(function (m) { s += label(m.p, y - 19 - m.k * 19, m.label, 15, COL.orange); });
    return figure(svgTag(W, H, s, o), o, keys);
  }

  /* ---------- dot diagram ---------- o.values; o.marks [{x, label, color}]; o.hi: fn(value) -> true for a coloured dot; o.xl */
  function dots(o) {
    var v = o.values.slice().sort(function (p, q) { return p - q; }), all = v.concat((o.marks || []).map(function (m) { return m.x; })), lo = Math.min.apply(0, all), hi = Math.max.apply(0, all), sp = hi - lo || 1;
    var cnt = {}, top = 0; v.forEach(function (x) { cnt[x] = (cnt[x] || 0) + 1; top = Math.max(top, cnt[x]); });
    var W = 480, gap = Math.min(16, 150 / top), marks = (o.marks || []), H = Math.max(40, top * gap + 14) + 46 + marks.length * 20 + (o.xl ? 16 : 0), y = H - 32 - (o.xl ? 16 : 0), s = '', d = Math.max(Number.isInteger(lo) && Number.isInteger(hi) ? 1 : 0, step(sp * 1.1, 11));
    function X(q) { return 30 + (q - lo + sp * 0.04) / (sp * 1.08) * (W - 60); }
    s += '<path d="M10 ' + y + 'H' + (W - 10) + '" stroke="#334155" stroke-width="1.8"/>';
    for (var i = Math.ceil(lo / d - 1e-9); i * d <= hi + 1e-9; i++) s += '<path d="M' + n1(X(i * d)) + ' ' + y + 'v6" stroke="#334155" stroke-width="1.5"/>' + label(X(i * d), y + 16, num(i * d, 4), 13, COL.grey);
    marks.forEach(function (m, k) { var c = col(m.color, k + 1), h = 12 + k * 20, M = measure(m.label, 14), x = X(m.x); s += '<path d="M' + n1(x) + ' ' + (h + 8) + 'V' + y + '" stroke="' + c + '" stroke-width="2.4" stroke-dasharray="6 4"/>' + label(Math.min(Math.max(x, M.w / 2 + 4), W - M.w / 2 - 4), h, m.label, 14, c); });
    var seen = {}, r = Math.min(6.5, gap * 0.42);
    v.forEach(function (x) { seen[x] = (seen[x] || 0) + 1; s += '<circle cx="' + n1(X(x)) + '" cy="' + n1(y - 2 - gap * (seen[x] - 0.4)) + '" r="' + n1(r) + '" fill="' + (o.hi && o.hi(x) ? COL.orange : COL.blue) + '"/>'; });
    if (o.xl) s += label(W / 2, H - 9, '"' + o.xl + '"', 14, COL.grey);
    return figure(svgTag(W, H, s, o), o, []);
  }

  function show(fn) { try { return fn() || ''; } catch (e) { console.warn('answer picture', e); return ''; } }
  /* the graph of y = ax² + bx + c with its real roots, for "solve this quadratic" */
  function quad(a, b, c, o) {
    o = o || {}; var v = o.v || 'x', D = b * b - 4 * a * c, h = -b / (2 * a), k = c - b * b / (4 * a), f = function (x) { return a * x * x + b * x + c; }, rs = D > 1e-9 ? [(-b - Math.sqrt(D)) / (2 * a), (-b + Math.sqrt(D)) / (2 * a)].sort(function (p, q) { return p - q; }) : D > -1e-9 ? [h] : [];
    var fmt = o.fmt || frac, half = rs.length === 2 ? (rs[1] - rs[0]) * 0.75 : Math.max(2, Math.sqrt(Math.abs(k / a)) * 1.6);
    var pts = rs.map(function (r) { var bad = o.reject && o.reject(r); return { x: r, y: 0, label: fmt(r) + (bad ? ' "(rejected)"' : ''), color: bad ? 'grey' : 'orange', cross: bad }; }), X = [h - half, h + half];
    if (o.x) X = o.x; else { X = [Math.min(X[0], -half * 0.15), Math.max(X[1], half * 0.15)]; }
    if (o.tp) pts.push({ x: h, y: k, label: o.tpLabel || '(' + fmt(h) + ', ' + fmt(k) + ')', color: 'purple' });
    var ex = Math.abs(k) || Math.abs(a) * half * half * 0.5;
    var Y = o.y || (a > 0 ? [Math.min(k, 0) - ex * 0.25, Math.max(k, 0) + ex * (rs.length === 2 ? 0.8 : 1.4)] : [Math.min(k, 0) - ex * (rs.length === 2 ? 0.8 : 1.4), Math.max(k, 0) + ex * 0.25]);
    return graph(Object.assign({ x: X, y: Y, xl: v, yl: v === 'y' ? 'z' : 'y' }, o, { curves: [{ f: f, label: o.label }].concat(o.curves || []), pts: pts.concat(o.pts || []) }));
  }
  window.HubPic = { graph: graph, numline: numline, dots: dots, quad: quad, num: num, frac: frac, show: show, col: COL };
})();
