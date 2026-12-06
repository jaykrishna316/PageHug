// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-e117c58d
/* =========================================================================
   takeovers.js — the FULL-PAGE finales.

   When a story reaches its end, the strip is not the only thing that moves: the ending
   spills out over the whole page. A big transparent canvas covers the viewport (it never
   blocks clicks), draws the finale, and a small DOM card shows the headline and a real
   button. Every effect is a pure function of "seconds since the finale began", so it is
   deterministic and cheap, and it is removed the moment the reader scrolls back up.

       FUSE.Takeover.start(takeoverSpec, { brand, stripRect, anchor:{x,y,k} })  -> { stop() }

   Styles: scatter · tree-crash · bear-hug · neon-open · ribbon · rocket · balloons ·
           coins · sale · gifts · confetti
   ========================================================================= */
(function (global) {
  'use strict';
  var FUSE = global.FUSE = global.FUSE || {}, doc = global.document, TAU = Math.PI * 2;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function hash(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function eo3(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); }
  function ei2(t) { t = clamp(t, 0, 1); return t * t; }
  function eio(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function eoBack(t) { t = clamp(t, 0, 1); var c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
  function hexRGB(h, d) {
    if (typeof h !== 'string') return d || [229, 68, 58];
    h = h.replace('#', ''); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16); return isNaN(n) ? (d || [229, 68, 58]) : [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function mixc(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
  function rgba(c, a) { return 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + (a == null ? 1 : +a.toFixed(3)) + ')'; }
  function shade(c, f) { return f < 1 ? [c[0] * f, c[1] * f, c[2] * f] : mixc(c, [255, 255, 255], f - 1); }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function glowAt(g, x, y, r, col, a) { var gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, rgba(col, a)); gr.addColorStop(1, rgba(col, 0)); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  function heart(g, x, y, s) { g.beginPath(); g.moveTo(x, y + s * 0.9); g.bezierCurveTo(x - s * 1.5, y - s * 0.1, x - s * 0.7, y - s * 1.1, x, y - s * 0.4); g.bezierCurveTo(x + s * 0.7, y - s * 1.1, x + s * 1.5, y - s * 0.1, x, y + s * 0.9); g.closePath(); }
  var EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",system-ui,sans-serif';
  var DEFAULT_PRODUCTS = [{ name: 'New arrival', emoji: '🛍️', price: '' }, { name: 'Gift', emoji: '🎁', price: '' }, { name: 'Best seller', emoji: '⭐', price: '' }, { name: 'Hot', emoji: '🔥', price: '' }, { name: 'Premium', emoji: '💎', price: '' }, { name: 'Party', emoji: '🎉', price: '' }];
  var imgCache = {};
  function getImg(src) { if (!src) return null; var e = imgCache[src]; if (!e) { e = imgCache[src] = { img: new Image(), ok: false }; e.img.onload = function () { e.ok = true; }; e.img.crossOrigin = 'anonymous'; e.img.src = src; } return e.ok ? e.img : null; }

  /* ---------- page shake: nudge <body> with left/top (a transform would break position:fixed) ---------- */
  var shk = { on: false, orig: null, ox: '' };
  function shake(x, y) {
    var b = doc.body; if (!b) return;
    if (!shk.on) { shk.on = true; shk.orig = { p: b.style.position, l: b.style.left, t: b.style.top }; shk.ox = doc.documentElement.style.overflowX; if (global.getComputedStyle(b).position === 'static') b.style.position = 'relative'; doc.documentElement.style.overflowX = 'hidden'; }
    b.style.left = x.toFixed(1) + 'px'; b.style.top = y.toFixed(1) + 'px';
  }
  function unshake() { if (!shk.on) return; var b = doc.body; b.style.position = shk.orig.p; b.style.left = shk.orig.l; b.style.top = shk.orig.t; doc.documentElement.style.overflowX = shk.ox; shk.on = false; }

  /* ======================================================================
     STYLES. Each: { ui: seconds before the card shows, pos: where the card sits, draw(c) }
     c = { g, W, H, t, sc, brand, col (brand rgb), o:{x,y,k}, floor, spec, shake(x,y) }
     ====================================================================== */
  var STYLES = {};

  /* ---- products fly out of the box and land all over the page ---- */
  STYLES.scatter = {
    ui: 1.4, pos: 'top',
    draw: function (c) {
      var g = c.g, W = c.W, H = c.H, t = c.t, sc = c.sc, B = c.brand, P = (B.products && B.products.length) ? B.products : DEFAULT_PRODUCTS;
      var N0 = Math.min(c.spec.count || 12, 24), cols = W < 700 ? 3 : W < 1000 ? 5 : 6;
      var uiB = Math.max(H * 0.06, 14) + 240 * clamp(sc, 0.85, 1.1), uiHalf = Math.min(W * 0.34, 300), cardH = 128 * sc, y0c = 16 + 58 * sc, y1c = c.floor - 74 * sc;
      var rows = Math.max(1, Math.floor((y1c - y0c) / cardH + 0.35)), cw = (W - 40) / cols, ch = rows > 1 ? (y1c - y0c) / (rows - 1) : 0, cells = [];
      for (var ri = 0; ri < rows; ri++) for (var ci = 0; ci < cols; ci++) { var ccx = 20 + (ci + 0.5) * cw, ccy = rows > 1 ? y0c + ri * ch : (y0c + y1c) / 2; if (Math.abs(ccx - W / 2) < uiHalf + 36 * sc && ccy - 62 * sc < uiB) continue; cells.push({ x: ccx, y: ccy, k: hash((ri * 7 + ci) * 13.7) }); }
      cells.sort(function (a, b) { return a.k - b.k; });
      var N = Math.min(N0, cells.length);
      /* pop at the box */
      var pu = t / 0.9;
      if (pu < 1) { g.save(); g.globalCompositeOperation = 'lighter'; glowAt(g, c.o.x, c.o.y - 26 * sc, 90 * sc * (0.5 + pu), [255, 226, 160], 0.55 * (1 - pu)); g.restore(); }
      for (var order = 0; order < N; order++) {
        var i = N - 1 - order;                       /* draw the nearest (lowest) last */
        var gx = cells[i].x + (hash(i * 3.1) - 0.5) * cw * 0.22, gy = cells[i].y + (hash(i * 5.7) - 0.5) * 22 * sc;
        var t0 = 0.1 + i * 0.07, fl = 0.8 + hash(i * 1.9) * 0.3, u = (t - t0) / fl;
        if (u < 0) continue;
        var x, y, rot, s;
        if (u < 1) {
          var e = eo3(u); x = lerp(c.o.x, gx, e); y = lerp(c.o.y - 30 * sc, gy, u * u * 0.35 + u * 0.65) - Math.sin(Math.PI * u) * H * (0.28 + hash(i * 2.3) * 0.2);
          rot = u * (3 + hash(i) * 6) * (hash(i * 7) > 0.5 ? 1 : -1); s = lerp(0.3, 1, eo3(u * 1.4));
        } else {
          var tb = t - t0 - fl; x = gx; y = gy - Math.abs(Math.sin(tb * 7.5)) * Math.exp(-tb * 3.4) * 26 * sc + Math.sin(t * 1.4 + i) * 1.6;
          rot = ((hash(i * 4.4) - 0.5) * 0.3) * (1 - Math.exp(-tb * 6)) + Math.sin(tb * 7.5) * Math.exp(-tb * 4) * 0.12; s = 1 + Math.exp(-tb * 8) * Math.abs(Math.sin(tb * 7.5)) * -0.08;
          if (tb < 0.5) { /* landing puff */ var pf = tb / 0.5; g.fillStyle = 'rgba(255,255,255,' + (0.28 * (1 - pf)) + ')'; for (var d = 0; d < 6; d++) { g.beginPath(); g.arc(x + (d - 2.5) * 16 * sc * (0.5 + pf), gy + 54 * sc - pf * 8, (5 + pf * 14) * sc, 0, TAU); g.fill(); } }
          g.fillStyle = 'rgba(0,0,0,0.22)'; g.beginPath(); g.ellipse(x, gy + 58 * sc, 40 * sc * s, 8 * sc * s, 0, 0, TAU); g.fill();
        }
        card(g, c, P[i % P.length], x, y, rot, s * sc, i);
      }
    }
  };
  function card(g, c, pr, x, y, rot, s, i) {
    var w = 96, h = 116, col = pr.color ? hexRGB(pr.color) : mixc(c.col, [255, 255, 255], 0.1 + 0.5 * hash(i * 3.3)), img = getImg(pr.img);
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
    g.shadowColor = 'rgba(0,0,0,0.28)'; g.shadowBlur = 18; g.shadowOffsetY = 8;
    g.fillStyle = '#fff'; rr(g, -w / 2, -h / 2, w, h, 14); g.fill(); g.shadowColor = 'transparent';
    g.fillStyle = rgba(col, 1); g.save(); rr(g, -w / 2, -h / 2, w, h * 0.62, 14); g.clip(); g.fillRect(-w / 2, -h / 2, w, h * 0.62);
    var gr = g.createLinearGradient(0, -h / 2, 0, h * 0.12); gr.addColorStop(0, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(-w / 2, -h / 2, w, h * 0.62);
    if (img) { var ar = img.width / img.height, ih = h * 0.56, iw = ih * ar; if (iw > w - 10) { iw = w - 10; ih = iw / ar; } g.drawImage(img, -iw / 2, -h / 2 + (h * 0.62 - ih) / 2, iw, ih); }
    g.restore();
    if (!img) { g.font = '46px ' + EMOJI_FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#222'; g.fillText(pr.emoji || '★', 0, -h * 0.19); }
    g.fillStyle = '#231b2e'; g.font = '700 12.5px system-ui,-apple-system,"Segoe UI",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(pr.name, 0, h * 0.2, w - 12);
    if (pr.price) { g.fillStyle = rgba(shade(c.col, 0.85), 1); rr(g, -22, h * 0.3, 44, 18, 9); g.fill(); g.fillStyle = '#fff'; g.font = '800 11.5px system-ui,sans-serif'; g.fillText(pr.price, 0, h * 0.3 + 9.5); }
    g.restore();
  }

  /* ---- the last tree of the cascade falls out of the strip onto the page ---- */
  function bigTree(g, h0, col) {
    var bark = g.createLinearGradient(-h0 * 0.06, 0, h0 * 0.06, 0); bark.addColorStop(0, '#4b3320'); bark.addColorStop(0.55, '#7c5632'); bark.addColorStop(1, '#8e653a');
    g.fillStyle = bark; g.beginPath(); g.moveTo(-h0 * 0.055, 0); g.lineTo(-h0 * 0.036, -h0 * 0.62); g.lineTo(h0 * 0.036, -h0 * 0.62); g.lineTo(h0 * 0.055, 0); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(40,26,14,0.35)'; g.lineWidth = h0 * 0.004; for (var b = 0; b < 7; b++) { g.beginPath(); g.moveTo(-h0 * 0.03 + b * h0 * 0.01, -h0 * 0.02); g.lineTo(-h0 * 0.022 + b * h0 * 0.008, -h0 * 0.58); g.stroke(); }
    g.strokeStyle = '#6a4a2a'; g.lineWidth = h0 * 0.018; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -h0 * 0.4); g.lineTo(-h0 * 0.12, -h0 * 0.56); g.moveTo(0, -h0 * 0.46); g.lineTo(h0 * 0.12, -h0 * 0.62); g.stroke();
    var lumps = [[0, -0.8, 0.22], [-0.16, -0.72, 0.16], [0.16, -0.72, 0.17], [-0.07, -0.93, 0.15], [0.1, -0.92, 0.14], [0, -0.68, 0.17], [-0.2, -0.86, 0.1], [0.21, -0.84, 0.1]];
    var green = [col ? col[0] : 79, col ? col[1] : 143, col ? col[2] : 60];
    lumps.forEach(function (l, i) {
      var cx = l[0] * h0, cy = l[1] * h0, r = l[2] * h0, gr = g.createRadialGradient(cx - r * 0.3, cy - r * 0.4, r * 0.1, cx, cy, r * 1.05);
      gr.addColorStop(0, rgba(mixc(green, [215, 255, 150], 0.28), 1)); gr.addColorStop(1, rgba(shade(green, 0.6), 1)); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill();
    });
    g.fillStyle = 'rgba(255,255,230,0.12)'; g.beginPath(); g.arc(-h0 * 0.06, -h0 * 0.9, h0 * 0.07, 0, TAU); g.fill();
  }
  STYLES['tree-crash'] = {
    ui: 2.0, pos: 'top',
    draw: function (c) {
      var g = c.g, W = c.W, H = c.H, t = c.t, o = c.o, sc = c.sc;
      var dirn = c.spec.dir === 'left' ? -1 : c.spec.dir === 'right' ? 1 : (o.x > W / 2 ? -1 : 1), h0 = 140 * Math.max(0.7, o.k || 1);
      if ((dirn < 0 ? o.x : W - o.x) < W * 0.42 && (dirn < 0 ? W - o.x : o.x) > (dirn < 0 ? o.x : W - o.x)) dirn = -dirn;
      var reachLen = dirn < 0 ? o.x : W - o.x, target = clamp(reachLen * 0.97, Math.min(W * 0.5, 520), Math.min(W * 0.95, H * 1.4)), S = target / (h0 * 1.02);
      var TF = 1.35, thf = 1.5, landY = Math.min(o.y - 40, H * 0.64), pivY;
      var th, s;
      if (t < TF) { var u = t / TF; th = Math.pow(u, 2.1) * thf; s = lerp(1, S, Math.pow(u, 1.5)); pivY = lerp(o.y, landY, eio(Math.pow(u, 1.2))); }
      else { var tb = t - TF; th = thf - Math.abs(Math.sin(tb * 6.5)) * Math.exp(-tb * 3.6) * 0.1; s = S * (1 + Math.abs(Math.sin(tb * 6.5)) * Math.exp(-tb * 3.6) * 0.03); pivY = landY + Math.abs(Math.sin(tb * 6.5)) * Math.exp(-tb * 3.6) * 6; }
      /* shadow of the fall on the page */
      var imp = t - TF;
      if (t > 0.4) { g.save(); g.fillStyle = 'rgba(0,0,0,' + (0.2 * clamp((t - 0.4) / 0.9, 0, 1)) + ')'; g.translate(o.x + dirn * 18 * sc, pivY + 26 * sc); g.rotate(dirn * th); g.fillRect(-h0 * s * 0.06, -h0 * s * 0.96, h0 * s * 0.12, h0 * s * 0.96); g.restore(); }
      /* stump stays behind */
      g.save(); g.translate(o.x, o.y); g.fillStyle = '#6b4a2c'; g.fillRect(-9 * o.k, -10 * o.k, 18 * o.k, 10 * o.k); g.fillStyle = '#e8c998'; g.beginPath(); g.ellipse(0, -10 * o.k, 9 * o.k, 2.6 * o.k, 0, 0, TAU); g.fill(); g.restore();
      g.save(); g.translate(o.x, pivY); g.rotate(dirn * th); g.scale(s, s); bigTree(g, h0, null); g.restore();
      if (imp > 0) {
        var amp = Math.exp(-imp * 4.2) * 18 * sc; c.shake(Math.sin(imp * 60) * amp, Math.cos(imp * 47) * amp * 0.7);
        if (imp < 0.18) { g.fillStyle = 'rgba(255,248,225,' + (0.34 * (1 - imp / 0.18)) + ')'; g.fillRect(0, 0, W, H); }
        /* dust along the trunk + a ring of leaves */
        var cxp = o.x + dirn * Math.sin(th) * h0 * s * 0.55, cyp = pivY - Math.cos(th) * h0 * s * 0.55;
        for (var d = 0; d < 26; d++) {
          var a = hash(d * 2.7) * TAU, sp = (120 + hash(d * 5.1) * 380) * sc, age = imp, px = cxp + Math.cos(a) * sp * age * 1.1, py = cyp - Math.abs(Math.sin(a)) * sp * age * 0.8 + age * age * 120 * sc, r = (7 + hash(d) * 13) * sc * (0.6 + age * 1.3), al = Math.max(0, 0.42 * (1 - age / 1.1));
          g.fillStyle = 'rgba(176,152,112,' + al + ')'; g.beginPath(); g.arc(px, py, r, 0, TAU); g.fill();
        }
        for (var l = 0; l < 54; l++) {
          var la = hash(l * 3.3) * TAU, ls = (160 + hash(l * 7.7) * 520) * sc, ax = o.x + dirn * (Math.sin(th) * h0 * s * (0.62 + hash(l) * 0.38)) + Math.cos(la) * ls * imp, ay = pivY - Math.cos(th) * h0 * s * (0.55 + hash(l * 2) * 0.4) - Math.abs(Math.sin(la)) * ls * imp * 0.6 + imp * imp * 380 * sc;
          g.save(); g.translate(ax, ay); g.rotate(imp * 6 + l); g.fillStyle = rgba(mixc([86, 150, 60], [190, 230, 110], hash(l * 1.1)), Math.max(0, 1 - imp / 2.4)); g.beginPath(); g.ellipse(0, 0, 7 * sc, 3.2 * sc, 0, 0, TAU); g.fill(); g.restore();
        }
      } else if (t > TF * 0.62) { c.shake((hash(Math.floor(t * 60)) - 0.5) * 2 * (t / TF), 0); }
    }
  };

  /* ---- two huge bear paws hug the edges of the page ---- */
  function paw(g, x, y, ang, s, fur, light, sleeve) {
    g.save(); g.translate(x, y); g.rotate(ang); g.scale(s, s);
    g.fillStyle = rgba(sleeve, 1); g.beginPath(); g.moveTo(-460, -70); g.lineTo(-250, -64); g.lineTo(-250, 64); g.lineTo(-460, 70); g.closePath(); g.fill();
    g.fillStyle = rgba(shade(sleeve, 0.7), 1); g.fillRect(-256, -66, 14, 132);
    var ag = g.createLinearGradient(0, -60, 0, 60); ag.addColorStop(0, rgba(shade(fur, 1.15), 1)); ag.addColorStop(1, rgba(shade(fur, 0.8), 1));
    g.fillStyle = ag; g.beginPath(); g.moveTo(-250, -58); g.lineTo(-40, -66); g.arc(-40, 0, 66, -Math.PI / 2, Math.PI / 2); g.lineTo(-250, 58); g.closePath(); g.fill();
    g.beginPath(); g.arc(0, 0, 92, 0, TAU); g.fillStyle = ag; g.fill();
    g.fillStyle = rgba(light, 1); g.beginPath(); g.ellipse(12, 16, 46, 38, 0, 0, TAU); g.fill();
    [[-34, -34, 15], [-8, -52, 16], [22, -52, 16], [48, -34, 15]].forEach(function (b) { g.beginPath(); g.ellipse(b[0] + 18, b[1] + 8, b[2], b[2] * 1.2, 0, 0, TAU); g.fill(); });
    g.restore();
  }
  STYLES['bear-hug'] = {
    ui: 1.3, pos: 'center',
    draw: function (c) {
      var g = c.g, W = c.W, H = c.H, t = c.t, sc = c.sc, fur = [154, 107, 71], light = [236, 210, 174];
      var e = eoBack(t / 1.0), sq = t > 1.1 ? Math.sin((t - 1.1) * 4.2) * 0.5 + 0.5 : 0, reach = lerp(-520 * sc, W * 0.085 + 40 * sc, clamp(e, 0, 1.05)) + sq * 16 * sc;
      var cy = H * 0.5 + Math.sin(t * 1.6) * 6;
      g.save(); g.globalCompositeOperation = 'lighter'; var pul = 0.5 + 0.5 * Math.sin(t * 4.2); var vg = g.createRadialGradient(W / 2, H / 2, H * 0.2, W / 2, H / 2, W * 0.7); vg.addColorStop(0, 'rgba(255,120,150,0)'); vg.addColorStop(1, 'rgba(255,120,150,' + (0.16 * eio(t / 1) * (0.7 + 0.3 * pul)) + ')'); g.fillStyle = vg; g.fillRect(0, 0, W, H); g.restore();
      paw(g, reach + 0, cy, 0, 1.0 * sc, fur, light, c.col);
      paw(g, W - reach, cy, Math.PI, 1.0 * sc, fur, light, c.col);
      /* the heart, and hearts that float up */
      if (t > 0.8) { var hs = (60 + sq * 8) * sc * eoBack((t - 0.8) / 0.5); g.save(); g.shadowColor = 'rgba(255,60,100,0.55)'; g.shadowBlur = 40; g.fillStyle = '#ff4d78'; heart(g, W / 2, H * 0.13, hs); g.fill(); g.shadowColor = 'transparent'; g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(W / 2 - hs * 0.45, H * 0.13 - hs * 0.35, hs * 0.2, hs * 0.12, -0.6, 0, TAU); g.fill(); g.restore(); }
      for (var i = 0; i < 16; i++) { var tt = (t * 0.45 + i * 0.137) % 1, hx = W * (0.2 + hash(i * 3.3) * 0.6) + Math.sin(tt * 6 + i) * 24, hy = H * 0.9 - tt * H * 0.85; if (t < 1.0) continue; g.fillStyle = rgba(mixc([255, 90, 130], [255, 200, 210], hash(i)), 0.85 * Math.sin(tt * Math.PI)); heart(g, hx, hy, (10 + hash(i * 1.7) * 14) * sc); g.fill(); }
    }
  };

  /* ---- the shop opens: lights up, neon OPEN sign ---- */
  STYLES['neon-open'] = {
    ui: 1.8, pos: 'low',
    draw: function (c) {
      var g = c.g, W = c.W, H = c.H, t = c.t, sc = c.sc, neon = mixc(c.col, [255, 255, 255], 0.25);
      g.fillStyle = 'rgba(10,8,22,' + (0.62 * eio(t / 0.7)) + ')'; g.fillRect(0, 0, W, H);
      var drop = eoBack(t / 0.8), sw = Math.min(W * 0.86, 560 * sc * 1.1), sh = sw * 0.34, cx = W / 2, cy = lerp(-sh, H * 0.3, clamp(drop, 0, 1.05)) + Math.sin(t * 1.3) * 2;
      var fl = t < 0.9 ? 0 : (t < 1.5 ? (Math.sin(t * 90) > 0.2 ? 1 : 0.15) : (Math.sin(t * 31) > -0.97 ? 1 : 0.55));
      g.strokeStyle = 'rgba(190,190,205,0.8)'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx - sw * 0.4, 0); g.lineTo(cx - sw * 0.4, cy - sh / 2); g.moveTo(cx + sw * 0.4, 0); g.lineTo(cx + sw * 0.4, cy - sh / 2); g.stroke();
      g.fillStyle = '#16121f'; rr(g, cx - sw / 2, cy - sh / 2, sw, sh, sh * 0.2); g.fill();
      g.save(); g.shadowColor = rgba(neon, fl); g.shadowBlur = 26 * fl; g.strokeStyle = rgba(mixc(neon, [255, 255, 255], 0.55 * fl), 0.35 + 0.65 * fl); g.lineWidth = 5; rr(g, cx - sw / 2 + 10, cy - sh / 2 + 10, sw - 20, sh - 20, sh * 0.15); g.stroke();
      g.font = '900 ' + (sh * 0.5) + 'px system-ui,-apple-system,"Segoe UI",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = rgba(mixc(neon, [255, 255, 255], 0.6), 0.25 + 0.75 * fl); g.fillText('OPEN', cx, cy + sh * 0.05);
      g.shadowBlur = 12 * fl; g.font = '800 ' + (sh * 0.13) + 'px system-ui,sans-serif'; g.fillStyle = rgba(mixc(neon, [255, 255, 255], 0.5), 0.3 + 0.7 * fl); g.fillText((c.brand.name || '').toUpperCase().slice(0, 24), cx, cy - sh * 0.3, sw * 0.8); g.restore();
      g.save(); g.globalCompositeOperation = 'lighter'; glowAt(g, cx, cy, sw * 0.9, neon, 0.28 * fl); var cone = g.createLinearGradient(0, cy, 0, H); cone.addColorStop(0, rgba(neon, 0.16 * fl)); cone.addColorStop(1, rgba(neon, 0)); g.fillStyle = cone; g.beginPath(); g.moveTo(cx - sw * 0.3, cy + sh / 2); g.lineTo(cx + sw * 0.3, cy + sh / 2); g.lineTo(cx + sw * 0.9, H); g.lineTo(cx - sw * 0.9, H); g.closePath(); g.fill();
      for (var i = 0; i < 22; i++) { var bx = W * hash(i * 3.7), by = H * (0.2 + 0.8 * ((hash(i * 9.1) + t * 0.03 * (0.5 + hash(i))) % 1)), br = (14 + hash(i * 2.2) * 40) * sc; glowAt(g, bx, by, br, mixc(neon, [255, 220, 150], hash(i)), 0.09 * fl); }
      g.restore();
    }
  };

  /* ---- grand opening: scissors snip a ribbon, confetti cannons ---- */
  STYLES.ribbon = {
    ui: 2.0, pos: 'low',
    draw: function (c) {
      var g = c.g, W = c.W, H = c.H, t = c.t, sc = c.sc, y = H * 0.4, th = 40 * sc, TC = 1.5;
      var cutX = W / 2, sx = lerp(-80, cutX, eio(t / TC)), open = t < TC ? 0.35 + 0.35 * Math.abs(Math.sin(t * 12)) : 0.05;
      function ribbonHalf(x0, x1, fall, side) {
        g.save(); g.translate(side < 0 ? x0 : x1, y); g.rotate(fall * 0.5 * -side * -1); var len = x1 - x0;
        g.translate(side < 0 ? 0 : -len * 0, 0); g.restore();
      }
      if (t < TC) {
        g.fillStyle = rgba(c.col, 1); g.fillRect(0, y - th / 2, W, th); g.fillStyle = 'rgba(255,255,255,0.28)'; g.fillRect(0, y - th / 2, W, th * 0.26); g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(0, y + th * 0.26, W, th * 0.24);
        g.fillStyle = 'rgba(255,255,255,0.8)'; g.font = '800 ' + (th * 0.42) + 'px system-ui,sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'center'; for (var x = 60; x < W; x += 220 * sc + 60) g.fillText((c.brand.name || '').toUpperCase().slice(0, 14), x, y);
      } else {
        var f = t - TC, ang = clamp(1.5 * (1 - Math.exp(-f * 3.4) * Math.cos(f * 7)), 0, 1.7);
        [-1, 1].forEach(function (sd) {
          g.save(); g.translate(sd < 0 ? 0 : W, y); g.rotate(sd < 0 ? ang : -ang);
          g.fillStyle = rgba(c.col, 1); g.fillRect(sd < 0 ? 0 : -W / 2, -th / 2, W / 2, th); g.fillStyle = 'rgba(255,255,255,0.28)'; g.fillRect(sd < 0 ? 0 : -W / 2, -th / 2, W / 2, th * 0.26); g.restore();
        });
      }
      /* bow stays on one end */
      if (t < TC) { g.fillStyle = rgba(shade(c.col, 0.8), 1); g.beginPath(); g.ellipse(cutX - 28 * sc, y - 4, 30 * sc, 18 * sc, -0.4, 0, TAU); g.ellipse(cutX + 28 * sc, y - 4, 30 * sc, 18 * sc, 0.4, 0, TAU); g.fill(); g.fillStyle = rgba(c.col, 1); g.beginPath(); g.arc(cutX, y, 13 * sc, 0, TAU); g.fill(); }
      if (t < TC + 0.1) { /* scissors */
        g.save(); g.translate(sx, y - 6); g.scale(sc * 1.25, sc * 1.25); g.rotate(0.05);
        g.fillStyle = 'rgba(226,230,240,1)'; g.strokeStyle = 'rgba(90,100,120,1)'; g.lineWidth = 1.4;
        [-1, 1].forEach(function (sd) { g.save(); g.rotate(sd * open * 0.5); g.beginPath(); g.moveTo(-6, -2); g.lineTo(54, sd * 3); g.lineTo(54, 0); g.lineTo(-6, 5); g.closePath(); g.fill(); g.stroke(); g.restore(); });
        g.strokeStyle = '#e44b57'; g.lineWidth = 5; g.beginPath(); g.ellipse(-22, -10, 12, 9, 0.2, 0, TAU); g.ellipse(-22, 10, 12, 9, -0.2, 0, TAU); g.stroke(); g.restore();
      }
      if (t >= TC) {
        var f2 = t - TC;
        if (f2 < 0.2) { g.fillStyle = 'rgba(255,255,255,' + (0.5 * (1 - f2 / 0.2)) + ')'; g.fillRect(0, 0, W, H); }
        confetti(g, c, f2, 120, 'cannons');
      }
    }
  };

  /* ---- confetti (shared) ---- */
  function confetti(g, c, t, n, mode) {
    var W = c.W, H = c.H, sc = c.sc, pal = [c.col, mixc(c.col, [255, 255, 255], 0.6), [255, 210, 90], [90, 190, 255], [255, 120, 170], [140, 230, 160]];
    for (var i = 0; i < n; i++) {
      var tt, x, y, col = pal[i % pal.length], sz = (6 + hash(i * 1.3) * 7) * sc;
      if (mode === 'cannons') {
        var side = i % 2 ? 1 : -1, a = (side < 0 ? -Math.PI / 2 + 0.25 + hash(i) * 0.7 : -Math.PI / 2 - 0.25 - hash(i) * 0.7), sp = (520 + hash(i * 5.7) * 640) * sc, age = t - hash(i * 2.3) * 0.08;
        if (age < 0) continue; x = (side < 0 ? 0 : W) + Math.cos(a) * sp * age * (1 - 0.3 * age) + Math.sin(age * 5 + i) * 6; y = H + Math.sin(a) * sp * age + 420 * sc * age * age;
        if (y > H + 40 || age > 4.5) continue;
      } else {
        tt = (t * (0.28 + hash(i) * 0.18) + hash(i * 6.1)) % 1; x = W * hash(i * 3.9) + Math.sin(t * 2 + i) * 26; y = -30 + tt * (H + 60);
      }
      g.save(); g.translate(x, y); g.rotate(t * (3 + hash(i) * 5) + i); g.scale(1, Math.abs(Math.cos(t * 4 + i * 1.7)) * 0.9 + 0.1); g.fillStyle = rgba(col, 0.95); g.fillRect(-sz / 2, -sz / 4, sz, sz / 2); g.restore();
    }
  }
  STYLES.confetti = { ui: 0.8, pos: 'center', draw: function (c) { var g = c.g; var f = eio(c.t / 0.4); g.save(); g.globalAlpha = f; confetti(g, c, c.t, 150, 'rain'); g.restore(); g.save(); g.globalCompositeOperation = 'lighter'; glowAt(g, c.W / 2, c.H / 2, c.H * 0.9, c.col, 0.12 * f); g.restore(); } };

  /* ---- a rocket crosses the whole page ---- */
  STYLES.rocket = {
    ui: 1.9, pos: 'top',
    draw: function (c) {
      var g = c.g, W = c.W, H = c.H, t = c.t, sc = c.sc, o = c.o, T0 = 0.12, D = 2.6;
      function path(tt) { var u = clamp((tt - T0) / D, 0, 1.3), e = ei2(u * 0.9) + u * 0.1; return { x: lerp(o.x, W * (o.x > W / 2 ? 0.34 : 0.66), eio(u)) + Math.sin(u * 7) * 14 * sc * u, y: lerp(o.y - 20, -240 * sc, e) }; }
      var p = path(t), q = path(t + 0.02), ang = Math.atan2(q.y - p.y, q.x - p.x) + Math.PI / 2;
      if (t > T0 && t < T0 + 1.6) c.shake((hash(Math.floor(t * 70)) - 0.5) * 6 * sc * Math.sin((t - T0) / 1.6 * Math.PI), (hash(Math.floor(t * 70) + 9) - 0.5) * 6 * sc * Math.sin((t - T0) / 1.6 * Math.PI));
      /* smoke trail */
      for (var i = 0; i < 46; i++) { var tt = t - i * 0.034; if (tt < T0) continue; var pp = path(tt), age = i * 0.034, r = (10 + age * 70) * sc; g.fillStyle = 'rgba(' + (230 - i) + ',' + (230 - i) + ',' + (240 - i) + ',' + (0.3 * (1 - age / 1.6)) + ')'; g.beginPath(); g.arc(pp.x + Math.sin(i * 1.7) * age * 20, pp.y + 34 * sc + age * 20, r, 0, TAU); g.fill(); }
      if (t <= T0 + D * 1.15) {
        g.save(); g.translate(p.x, p.y); g.rotate(ang); var s = sc * 1.9;
        g.save(); g.globalCompositeOperation = 'lighter'; glowAt(g, 0, 70 * s, 120 * s, [255, 150, 60], 0.55); g.restore();
        var fl = (50 + Math.sin(t * 50) * 10) * s; var fg = g.createLinearGradient(0, 30 * s, 0, 30 * s + fl); fg.addColorStop(0, 'rgba(255,250,210,1)'); fg.addColorStop(0.4, 'rgba(255,170,60,0.9)'); fg.addColorStop(1, 'rgba(255,80,20,0)'); g.fillStyle = fg; g.beginPath(); g.moveTo(-10 * s, 30 * s); g.quadraticCurveTo(0, 30 * s + fl * 1.15, 10 * s, 30 * s); g.closePath(); g.fill();
        var rg = g.createLinearGradient(-14 * s, 0, 14 * s, 0); rg.addColorStop(0, '#c9cfe0'); rg.addColorStop(0.5, '#fafbff'); rg.addColorStop(1, '#bcc3d8'); g.fillStyle = rg; g.beginPath(); g.moveTo(0, -62 * s); g.quadraticCurveTo(18 * s, -34 * s, 14 * s, 32 * s); g.lineTo(-14 * s, 32 * s); g.quadraticCurveTo(-18 * s, -34 * s, 0, -62 * s); g.closePath(); g.fill();
        g.fillStyle = rgba(c.col, 1); g.beginPath(); g.moveTo(0, -62 * s); g.quadraticCurveTo(10 * s, -52 * s, 12 * s, -42 * s); g.lineTo(-12 * s, -42 * s); g.quadraticCurveTo(-10 * s, -52 * s, 0, -62 * s); g.closePath(); g.fill();
        g.beginPath(); g.moveTo(-14 * s, 8 * s); g.lineTo(-30 * s, 36 * s); g.lineTo(-14 * s, 28 * s); g.closePath(); g.moveTo(14 * s, 8 * s); g.lineTo(30 * s, 36 * s); g.lineTo(14 * s, 28 * s); g.closePath(); g.fill();
        g.fillStyle = '#243651'; g.beginPath(); g.arc(0, -12 * s, 8.5 * s, 0, TAU); g.fill(); g.fillStyle = 'rgba(150,215,255,0.95)'; g.beginPath(); g.arc(0, -12 * s, 6.4 * s, 0, TAU); g.fill(); g.restore();
      }
      /* fireworks over the page once it's gone */
      var ft = t - (T0 + D * 0.72);
      if (ft > 0) {
        g.save(); g.globalCompositeOperation = 'lighter';
        for (var k = 0; k < 5; k++) {
          var age = ft - k * 0.38; if (age < 0 || age > 2.2) continue; var bx = W * (0.15 + hash(k * 4.4) * 0.7), by = H * (0.12 + hash(k * 7.7) * 0.34), hue = [[255, 220, 130], [255, 150, 120], [160, 220, 255], [255, 190, 255], mixc(c.col, [255, 255, 255], 0.3)][k];
          for (var s2 = 0; s2 < 34; s2++) { var an = s2 / 34 * TAU, spd = (150 + hash(k * 9 + s2) * 150) * sc; glowAt(g, bx + Math.cos(an) * spd * age, by + Math.sin(an) * spd * age + age * age * 90 * sc, 7 * sc, hue, Math.max(0, 1 - age / 2.1) * 0.9); }
        }
        g.restore();
      }
    }
  };

  /* ---- balloons rise through the whole page ---- */
  STYLES.balloons = {
    ui: 1.2, pos: 'top',
    draw: function (c) {
      var g = c.g, W = c.W, H = c.H, t = c.t, sc = c.sc, pal = [c.col, [255, 210, 90], [90, 190, 255], [255, 120, 170], [140, 230, 160], mixc(c.col, [255, 255, 255], 0.55)], N = 30;
      var ramp = clamp(t / 1.4, 0, 1);
      for (var i = 0; i < N; i++) {
        var v = (90 + hash(i * 2.2) * 120) * sc, period = (H + 360 * sc) / v, ph = (t * v + hash(i * 6.6) * (H + 360 * sc)) % (H + 360 * sc);
        if (t * v < hash(i * 6.6) * (H + 360 * sc) * 0 + 0 && false) continue;
        var born = hash(i * 3.3) * 1.2; if (t < born) continue;
        var rise = clamp((t - born) * v, 0, 1e9), y = H + 140 * sc - (rise % (H + 400 * sc)), x = W * (0.04 + 0.92 * hash(i * 4.9)) + Math.sin(t * 1.3 + i * 1.9) * 22 * sc, col = pal[i % pal.length], r = (30 + hash(i * 1.1) * 18) * sc;
        g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y + r * 1.15); g.quadraticCurveTo(x + Math.sin(t * 2 + i) * 10, y + r * 2.4, x + Math.sin(t * 1.4 + i) * 8, y + r * 3.8); g.stroke();
        var gr = g.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r * 1.2); gr.addColorStop(0, rgba(mixc(col, [255, 255, 255], 0.6), 1)); gr.addColorStop(1, rgba(col, 1));
        g.globalAlpha = ramp; g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, r * 0.84, r, 0, 0, TAU); g.fill();
        g.fillStyle = rgba(shade(col, 0.8), 1); g.beginPath(); g.moveTo(x - 4 * sc, y + r); g.lineTo(x + 4 * sc, y + r); g.lineTo(x, y + r + 7 * sc); g.closePath(); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.42)'; g.beginPath(); g.ellipse(x - r * 0.3, y - r * 0.38, r * 0.14, r * 0.28, -0.5, 0, TAU); g.fill(); g.globalAlpha = 1;
      }
      if (t > 0.6) confetti(g, c, t - 0.6, 60, 'rain');
    }
  };

  /* ---- a cloud of monarch butterflies drifts up across the page ---- */
  STYLES.butterflies = {
    ui: 1.4, pos: 'center',
    draw: function (c) {
      var g = c.g, W = c.W, H = c.H, t = c.t, sc = c.sc, N = 34, ramp = clamp(t / 1.2, 0, 1);
      for (var i = 0; i < N; i++) {
        var born = hash(i * 3.1) * 1.6; if (t < born) continue;
        var u = t - born, v = (70 + hash(i * 5.3) * 90) * sc, x0 = W * (0.02 + 0.96 * hash(i * 2.9)), size = (14 + hash(i * 7.7) * 16) * sc;
        var x = x0 + Math.sin(u * 0.9 + i * 1.7) * 60 * sc + u * (hash(i * 1.3) - 0.35) * 40 * sc, y = H + 40 * sc - u * v, flap = Math.abs(Math.cos(u * (7 + hash(i * 4.1) * 4) + i));
        if (y < -40 * sc) continue;
        g.save(); g.translate(x, y); g.rotate(Math.sin(u * 1.1 + i) * 0.35); g.globalAlpha = ramp;
        for (var sd = -1; sd <= 1; sd += 2) {
          g.save(); g.scale(sd * Math.max(0.14, flap), 1);
          g.fillStyle = 'rgb(255,138,31)'; g.beginPath(); g.moveTo(0, -size * 0.05); g.bezierCurveTo(size * 0.45, -size * 0.8, size * 1.1, -size * 0.7, size, -size * 0.15); g.bezierCurveTo(size * 0.95, size * 0.2, size * 0.45, size * 0.15, 0, 0); g.fill();
          g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(size * 0.5, size * 0.1, size * 0.85, size * 0.4, size * 0.6, size * 0.7); g.bezierCurveTo(size * 0.35, size * 0.85, size * 0.1, size * 0.45, 0, size * 0.1); g.fill();
          g.strokeStyle = 'rgb(24,20,28)'; g.lineWidth = Math.max(1, size * 0.05); g.beginPath(); g.moveTo(size * 0.05, -size * 0.05); g.lineTo(size * 0.95, -size * 0.45); g.moveTo(size * 0.05, 0); g.lineTo(size * 0.9, -size * 0.08); g.moveTo(size * 0.05, size * 0.05); g.lineTo(size * 0.5, size * 0.6); g.stroke();
          g.restore();
        }
        g.fillStyle = 'rgb(24,20,28)'; g.beginPath(); g.ellipse(0, size * 0.1, size * 0.07, size * 0.4, 0, 0, TAU); g.fill();
        g.restore();
      }
    }
  };

  /* ---- coins rain down ---- */
  STYLES.coins = {
    ui: 1.4, pos: 'top',
    draw: function (c) {
      var g = c.g, W = c.W, H = c.H, t = c.t, sc = c.sc, N = 70, floor = c.floor - 6 * sc;
      for (var i = 0; i < N; i++) {
        var born = hash(i * 3.1) * 2.2; if (t < born) continue;
        var v = (260 + hash(i * 5.3) * 220) * sc, y0 = -40, fy = floor - hash(i * 7.9) * 70 * sc, x = W * (0.03 + 0.94 * hash(i * 4.1)), tt = t - born, y = y0 + v * tt + 140 * sc * tt * tt;
        var bounced = y >= fy; if (bounced) { var tb = tt - Math.sqrt(Math.max(0, 2 * (fy - y0) / (2 * 140 * sc) + (v / (2 * 140 * sc)) * (v / (2 * 140 * sc))) - v / (2 * 140 * sc)); y = fy - Math.abs(Math.sin(tb * 6)) * Math.exp(-tb * 2.6) * 40 * sc; }
        var r = (13 + hash(i * 2.9) * 6) * sc, w = Math.abs(Math.cos(t * (5 + hash(i) * 6) + i * 2)) * r + 1.5;
        var gr = g.createLinearGradient(-w, 0, w, 0); gr.addColorStop(0, '#d79a1f'); gr.addColorStop(0.5, '#ffe27a'); gr.addColorStop(1, '#c98a12');
        g.save(); g.translate(x, y); g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, w, r, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(120,76,8,0.7)'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(0, 0, w * 0.72, r * 0.72, 0, 0, TAU); g.stroke();
        if (w > r * 0.5) { g.fillStyle = 'rgba(120,76,8,0.8)'; g.font = '800 ' + (r * 0.95) + 'px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$', 0, 1); }
        g.restore();
        if (bounced) { g.save(); g.globalCompositeOperation = 'lighter'; glowAt(g, x, fy, 18 * sc, [255, 236, 150], 0.35 * Math.exp(-(t - born) * 0.5) * Math.max(0, Math.sin(t * 9 + i))); g.restore(); }
      }
    }
  };

  /* ---- a SALE stamp slams onto the page ---- */
  STYLES.sale = {
    ui: 1.5, pos: 'low',
    draw: function (c) {
      var g = c.g, W = c.W, H = c.H, t = c.t, sc = c.sc, cx = W / 2, cy = H * 0.3, R = Math.min(W * 0.26, 140 * sc * 1.25);
      /* rays */
      g.save(); g.translate(cx, cy); g.rotate(t * 0.18); g.fillStyle = rgba(c.col, 0.2 * eio(t / 0.5)); for (var i = 0; i < 18; i++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, Math.max(W, H), i / 18 * TAU, (i + 0.5) / 18 * TAU); g.closePath(); g.fill(); } g.restore();
      var u = clamp(t / 0.42, 0, 1), s = u < 1 ? lerp(4, 1, ei2(u) * 0.2 + u * u * u * 0.8) : 1 + Math.exp(-(t - 0.42) * 7) * Math.sin((t - 0.42) * 22) * 0.06;
      if (t >= 0.42) { var im = t - 0.42; c.shake(Math.sin(im * 70) * Math.exp(-im * 7) * 16 * sc, Math.cos(im * 60) * Math.exp(-im * 7) * 10 * sc); g.strokeStyle = 'rgba(255,255,255,' + (0.6 * Math.max(0, 1 - im / 0.7)) + ')'; g.lineWidth = 8 * sc; g.beginPath(); g.arc(cx, cy, R * (1 + im * 3), 0, TAU); g.stroke(); }
      if (u > 0.2) {
        g.save(); g.translate(cx, cy); g.rotate(-0.14); g.scale(s, s); g.globalAlpha = clamp(u * 3, 0, 1);
        g.shadowColor = 'rgba(0,0,0,0.35)'; g.shadowBlur = 30; g.shadowOffsetY = 12; g.fillStyle = rgba(c.col, 1); g.beginPath(); for (var k = 0; k < 28; k++) { var a = k / 28 * TAU, rr0 = k % 2 ? R * 0.93 : R; g.lineTo(Math.cos(a) * rr0, Math.sin(a) * rr0); } g.closePath(); g.fill(); g.shadowColor = 'transparent';
        g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 3 * sc; g.setLineDash([10 * sc, 8 * sc]); g.beginPath(); g.arc(0, 0, R * 0.8, 0, TAU); g.stroke(); g.setLineDash([]);
        g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; var word = (c.spec.headline || 'SALE').toUpperCase(); g.font = '900 ' + (R * (word.length > 6 ? 0.34 : 0.5)) + 'px system-ui,-apple-system,"Segoe UI",sans-serif'; g.fillText(word, 0, -R * 0.06, R * 1.5);
        g.font = '800 ' + (R * 0.125) + 'px system-ui,sans-serif'; g.fillText((c.brand.tagline || c.spec.sub || '').toUpperCase().slice(0, 24), 0, R * 0.46, R * 1.2); g.restore();
      }
      /* price tags drifting down */
      for (var j = 0; j < 22; j++) { var tt = (t * 0.32 + hash(j * 4.3)) % 1, tx = W * hash(j * 8.1) + Math.sin(t * 2 + j) * 20, ty = -30 + tt * (H + 60); if (t < 0.5) continue; g.save(); g.translate(tx, ty); g.rotate(Math.sin(t * 2.2 + j) * 0.5); g.fillStyle = j % 2 ? '#fff' : rgba(mixc(c.col, [255, 255, 255], 0.2), 1); g.beginPath(); g.moveTo(-9 * sc, -12 * sc); g.lineTo(9 * sc, -12 * sc); g.lineTo(9 * sc, 10 * sc); g.lineTo(0, 17 * sc); g.lineTo(-9 * sc, 10 * sc); g.closePath(); g.fill(); g.fillStyle = 'rgba(0,0,0,0.5)'; g.beginPath(); g.arc(0, -7 * sc, 2.2 * sc, 0, TAU); g.fill(); g.restore(); }
    }
  };

  /* ---- gifts drop in, bounce, and pop open ---- */
  STYLES.gifts = {
    ui: 1.8, pos: 'top',
    draw: function (c) {
      var g = c.g, W = c.W, H = c.H, t = c.t, sc = c.sc, B = c.brand, P = (B.products && B.products.length) ? B.products : DEFAULT_PRODUCTS, N = Math.min(c.spec.count || 8, 10), pal = [c.col, [90, 170, 240], [250, 190, 70], [110, 200, 140], [240, 120, 170]];
      for (var i = 0; i < N; i++) {
        var gx = W * (0.08 + 0.84 * (i + 0.5) / N) + (hash(i * 3.1) - 0.5) * 40 * sc, gy = c.floor - (40 + hash(i * 5.3) * 120) * sc, t0 = 0.1 + hash(i * 7.7) * 0.9, size = (54 + hash(i * 2.3) * 24) * sc;
        var u = (t - t0) / 0.7; if (u < 0) continue;
        var y = u < 1 ? lerp(-size * 2, gy, u * u) : gy - Math.abs(Math.sin((u - 1) * 7)) * Math.exp(-(u - 1) * 3.2) * 36 * sc;
        var openT = t - (t0 + 1.7 + hash(i) * 0.5), col = pal[i % pal.length];
        g.save(); g.translate(gx, y); g.fillStyle = 'rgba(0,0,0,0.2)'; g.beginPath(); g.ellipse(0, size * 0.52 + (gy - y) * 0.0, size * 0.62, size * 0.1, 0, 0, TAU); g.fill();
        g.fillStyle = rgba(col, 1); g.fillRect(-size / 2, -size / 2, size, size); g.fillStyle = rgba(shade(col, 0.78), 1); g.fillRect(-size / 2, size * 0.38, size, size * 0.12);
        g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(-size * 0.07, -size / 2, size * 0.14, size);
        var lid = openT > 0 ? clamp(openT * 4, 0, 1) : 0;
        g.save(); g.translate(0, -size / 2 - lid * size * 0.9); g.rotate(lid * 0.7 * (i % 2 ? 1 : -1)); g.globalAlpha = 1 - clamp((openT - 0.4) * 2, 0, 1); g.fillStyle = rgba(shade(col, 1.1), 1); g.fillRect(-size * 0.56, -size * 0.2, size * 1.12, size * 0.2); g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(-size * 0.07, -size * 0.2, size * 0.14, size * 0.2); g.beginPath(); g.ellipse(-size * 0.16, -size * 0.28, size * 0.17, size * 0.1, -0.5, 0, TAU); g.ellipse(size * 0.16, -size * 0.28, size * 0.17, size * 0.1, 0.5, 0, TAU); g.fill(); g.restore();
        if (openT > 0) {
          var pr = P[i % P.length], rise = Math.sin(clamp(openT / 0.9, 0, 1) * Math.PI * 0.5) * size * 1.4, fs = size * 0.9 * eoBack(openT / 0.5);
          g.save(); g.globalCompositeOperation = 'lighter'; glowAt(g, 0, -size * 0.6, size * (1.4 + openT), [255, 236, 170], 0.4 * Math.max(0, 1 - openT / 1.2)); g.restore();
          g.font = fs + 'px ' + EMOJI_FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#222'; g.fillText(pr.emoji || '★', 0, -size * 0.55 - rise);
          for (var s2 = 0; s2 < 10; s2++) { var an = -Math.PI / 2 + (hash(i * 31 + s2) - 0.5) * 2.4, sp = (120 + hash(s2 * 3 + i) * 220) * sc, a2 = openT; g.fillStyle = rgba(pal[(s2 + i) % pal.length], Math.max(0, 1 - a2 / 1.3)); g.fillRect(Math.cos(an) * sp * a2 - 3, -size * 0.5 + Math.sin(an) * sp * a2 + 360 * sc * a2 * a2 - 3, 6 * sc, 6 * sc); }
        }
        g.restore();
      }
    }
  };

  STYLES.none = { ui: 0, pos: 'top', draw: function () { } };

  /* ======================================================================
     THE OVERLAY
     ====================================================================== */
  var CSS_ID = 'fuse-takeover-css', CSS = [
    '.fuse-take{position:fixed;inset:0;pointer-events:none;z-index:2147482900;transition:opacity .45s ease}',
    '.fuse-take canvas{position:absolute;inset:0;width:100%;height:100%;display:block}',
    '.fuse-take__ui{position:absolute;left:50%;transform:translate(-50%,14px);width:min(92vw,720px);text-align:center;opacity:0;transition:opacity .6s ease,transform .6s cubic-bezier(.2,.9,.3,1.1);font:16px/1.3 system-ui,-apple-system,"Segoe UI",sans-serif;color:#fff}',
    '.fuse-take__ui.is-on{opacity:1;transform:translate(-50%,0)}',
    '.fuse-take__ui--top{top:max(14px,6vh)}.fuse-take__ui--center{top:50%;transform:translate(-50%,-46%)}.fuse-take__ui--center.is-on{transform:translate(-50%,-50%)}.fuse-take__ui--low{top:56%}',
    '.fuse-take__h{display:inline-block;font-weight:900;font-size:clamp(24px,4.6vw,48px);letter-spacing:-.01em;line-height:1.05;padding:.18em .5em .22em;border-radius:18px;background:rgba(14,10,24,.88);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);box-shadow:0 14px 44px rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.14)}',
    '.fuse-take__s{margin:12px auto 0;max-width:30em;font-size:clamp(14px,2vw,19px);font-weight:600;padding:.4em .9em;border-radius:12px;background:rgba(14,10,24,.8);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);display:inline-block}',
    '.fuse-take__b{pointer-events:auto;display:inline-block;margin-top:16px;padding:.8em 1.7em;border-radius:999px;font-weight:800;font-size:clamp(15px,2.2vw,19px);color:#fff;text-decoration:none;box-shadow:0 10px 30px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.3);transition:transform .15s ease}',
    '.fuse-take__b:hover{transform:translateY(-2px) scale(1.03)}',
    '.fuse-take__x{pointer-events:auto;position:absolute;top:14px;right:14px;width:40px;height:40px;border-radius:50%;border:0;background:rgba(14,10,24,.7);color:#fff;font:700 20px/1 system-ui;cursor:pointer;opacity:0;transition:opacity .4s ease .8s;box-shadow:0 4px 16px rgba(0,0,0,.35)}',
    '.fuse-take__x.is-on{opacity:1}.fuse-take__x:hover{background:rgba(14,10,24,.95)}',
    '@media (prefers-reduced-motion:reduce){.fuse-take__ui{transition:none}}'
  ].join('');
  function esc(s) { return String(s).replace(/[&<>"]/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]; }); }

  function start(spec, opts) {
    opts = opts || {};
    var style = STYLES[spec.style] ? spec.style : 'none';
    if (style === 'none') return { stop: function () { }, dismissed: false };
    if (!doc.getElementById(CSS_ID)) { var st = doc.createElement('style'); st.id = CSS_ID; st.textContent = CSS; (doc.head || doc.documentElement).appendChild(st); }
    var brand = opts.brand || { name: 'Your Brand Here', color: '#e5443a', products: [], cta: { label: 'Shop now', url: '#' } };
    var def = STYLES[style], still = !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var root = doc.createElement('div'); root.className = 'fuse-take'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', spec.headline || brand.name);
    if (opts.z) root.style.zIndex = opts.z;
    var cv = doc.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); root.appendChild(cv);
    var ui = doc.createElement('div'); ui.className = 'fuse-take__ui fuse-take__ui--' + def.pos;
    var head = style === 'sale' ? '' : (spec.headline || brand.name), sub = spec.sub || brand.tagline || '';
    ui.innerHTML = (head ? '<div class="fuse-take__h">' + esc(head) + '</div>' : '') + (sub ? '<div><div class="fuse-take__s">' + esc(sub) + '</div></div>' : '') + '<div><a class="fuse-take__b" style="background:linear-gradient(180deg,' + esc(brand.color) + ',' + esc(brand.color) + 'e6)" href="' + esc(brand.cta && brand.cta.url || '#') + '">' + esc(brand.cta && brand.cta.label || 'Shop now') + '</a></div>';
    root.appendChild(ui);
    var xb = doc.createElement('button'); xb.className = 'fuse-take__x'; xb.type = 'button'; xb.setAttribute('aria-label', 'Close'); xb.textContent = '×'; root.appendChild(xb);
    doc.body.appendChild(root);

    var g = cv.getContext('2d'), W = 0, H = 0, dpr = 1, raf = 0, dead = false, t0 = 0, col = hexRGB(brand.color), inst = { dismissed: false };
    function size() { W = global.innerWidth; H = global.innerHeight; dpr = Math.min(global.devicePixelRatio || 1, W > 1400 ? 1.25 : 1.5); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    size(); global.addEventListener('resize', size);
    function origin() {
      var sr = opts.stripRect || { left: 0, top: H - 170, width: W, height: 170 }, a = opts.anchor;
      var k = a && a.k ? a.k : Math.max(0.6, sr.height / 170);
      if (a && a.x != null) return { x: sr.left + a.x, y: sr.top + a.y, k: k };
      return { x: W * (spec.origin == null ? 0.8 : spec.origin), y: sr.top + sr.height * 0.82, k: k };
    }
    xb.addEventListener('click', function () { inst.dismissed = true; fade(); });
    function fade() { root.style.opacity = '0'; global.setTimeout(function () { stop(); }, 460); }
    function stop() { if (dead) return; dead = true; global.cancelAnimationFrame(raf); global.removeEventListener('resize', size); unshake(); if (root.parentNode) root.parentNode.removeChild(root); }
    function frame(now) {
      if (dead) return;
      raf = global.requestAnimationFrame(frame);
      if (!t0) t0 = now;
      var t = still ? 9 : (now - t0) / 1000, sr = opts.stripRect, sc = clamp(Math.min(W / 1100, H / 650), 0.55, 1.35);
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      var live = opts.getRect ? opts.getRect() : sr;
      var o = origin(); if (live) { o.y = live.top + live.height * 0.82; }
      var floor = live ? live.top : H - 170;
      var shook = false, c = { g: g, W: W, H: H, t: t, sc: sc, brand: brand, col: col, o: o, floor: floor, spec: spec, shake: function (x, y) { shook = true; shake(x, y); } };
      g.save(); def.draw(c); g.restore();
      if (!shook) unshake();
      if (t > def.ui && !ui.classList.contains('is-on')) { ui.classList.add('is-on'); xb.classList.add('is-on'); }
    }
    raf = global.requestAnimationFrame(frame);
    inst.stop = function () { if (dead) return; root.style.opacity = '0'; global.setTimeout(stop, 300); unshake(); };
    inst.el = root;
    return inst;
  }

  FUSE.Takeover = { styles: Object.keys(STYLES).filter(function (k) { return k !== 'none'; }), start: start, STYLES: STYLES };
})(window);
