// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-66a81008
/* =========================================================================
   story-death-of-evil.js — "Death of Evil" (the story behind Diwali's lamps)

   Storyboard (scroll 0..1):
     0.00  omen        Lanka at night under a blood moon. Ravana's ten heads rise.
     0.10  arrival     Rama walks in alone, bow in hand.
     0.30  challenge   Ravana roars. A dark shockwave rolls across the field.
     0.42  battle      Fireballs are shot out of the air. Cut heads grow back.
     0.60  brahmastra  Everything dims. Rama draws the arrow of light.
     0.74  release     One arrow crosses the whole strip.
     0.80  impact      It finds the nectar of immortality at Ravana's navel.
     0.87  fall        He kneels, topples and burns away. Dawn breaks.
     0.965 finale      The first lamps are lit. Light wins.

   Everything below is a pure function of scroll progress `p` (so it scrubs both
   ways). The clock is only used for ambient flicker and drifting embers.
   Units: characters are drawn in "units" (Rama = 100 units tall, Ravana = 150),
   scaled by L.k so they fit any strip height.
   ========================================================================= */
(function (global) {
  'use strict';
  var FUSE = global.FUSE;
  var X = FUSE.Story.util;
  var clamp = X.clamp, lerp = X.lerp, smooth = X.smooth, hash = X.hash, noise = X.noise, mix = X.mix, rgba = X.rgba, track = X.track;
  var TAU = Math.PI * 2;

  /* ---------- storyboard (mirrored in stories/death-of-evil.story.json) ---- */
  var BEATS = [
    { id: 'omen',        from: 0.00,  to: 0.10,  caption: 'Ravana, the ten-headed king, rules Lanka in darkness' },
    { id: 'arrival',     from: 0.10,  to: 0.30,  caption: 'Rama walks alone to face him' },
    { id: 'challenge',   from: 0.30,  to: 0.42,  caption: 'Ten heads. Twenty arms. One roar.' },
    { id: 'battle',      from: 0.42,  to: 0.60,  caption: 'Every head he cuts down grows back' },
    { id: 'brahmastra',  from: 0.60,  to: 0.74,  caption: 'Rama draws the Brahmastra, the arrow of light' },
    { id: 'release',     from: 0.74,  to: 0.80,  caption: 'One arrow' },
    { id: 'impact',      from: 0.80,  to: 0.87,  caption: 'It finds the secret of his power' },
    { id: 'fall',        from: 0.87,  to: 0.965, caption: 'Evil falls. The darkness burns away' }
  ];

  /* ---------- palette ----------------------------------------------------- */
  var C = {
    skyTopE: [5, 6, 15], skyMidE: [34, 10, 24], skyLowE: [112, 24, 30],
    skyTopD: [44, 50, 116], skyMidD: [206, 104, 98], skyLowD: [255, 170, 72],
    fireA: [255, 214, 120], fireB: [255, 120, 40], fireC: [200, 40, 20],
    gold: [255, 206, 92], goldD: [160, 110, 34],
    ramaSkin: [48, 86, 150], ramaDeep: [24, 44, 92], ramaRim: [150, 205, 255],
    ravSkin: [58, 34, 32], ravDeep: [26, 12, 14], ravRim: [255, 86, 52]
  };

  /* ---------- layout (cached per size) ------------------------------------ */
  function layout(S) {
    var c = S.cache.L;
    if (c) return c;
    var W = S.W, H = S.H;
    var gh = clamp(H * 0.2, 20, 36);
    var fy = H - gh * 0.55;                 /* feet baseline */
    var k = fy * 0.0064;                    /* px per unit */
    var margin = H * 0.9;
    var sep = clamp(W * 0.64, H * 3.2, H * 7.5);
    var ramaStand = margin + H * 0.5;
    var ravX = ramaStand + sep;
    var WW = ravX + margin * 1.1;
    var zDuel = Math.min(1, W / (sep + H * 1.9));
    c = S.cache.L = { W: W, H: H, gh: gh, gTop: H - gh, fy: fy, k: k, margin: margin, sep: sep, ramaStand: ramaStand, ravX: ravX, WW: WW, zDuel: zDuel };
    return c;
  }

  /* ---------- small drawing helpers --------------------------------------- */
  function glow(g, x, y, r, c, a) {
    if (a <= 0.003 || r <= 0.2) return;
    var gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, rgba(c, a));
    gr.addColorStop(0.45, rgba(c, a * 0.4));
    gr.addColorStop(1, rgba(c, 0));
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function add(g, fn) { g.save(); g.globalCompositeOperation = 'lighter'; fn(); g.restore(); }
  function ik(x0, y0, x1, y1, l1, l2, dir) {
    var dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy);
    d = Math.max(0.001, Math.min(d, l1 + l2 - 0.01));
    var a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
    var h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    var ux = dx / Math.hypot(dx, dy || 0.0001), uy = dy / Math.hypot(dx, dy || 0.0001);
    return [x0 + ux * a - uy * h * dir, y0 + uy * a + ux * h * dir];
  }
  function limb(g, pts, w, col, rim, rimA) {
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = col; g.lineWidth = w;
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.stroke();
    if (rim) {
      g.strokeStyle = rgba(rim, rimA == null ? 0.55 : rimA); g.lineWidth = Math.max(0.6, w * 0.22);
      g.beginPath(); g.moveTo(pts[0][0] + w * 0.28, pts[0][1] - w * 0.1);
      for (var j = 1; j < pts.length; j++) g.lineTo(pts[j][0] + w * 0.28, pts[j][1] - w * 0.1);
      g.stroke();
    }
  }

  /* ---------- timeline: everything the story needs, derived from p -------- */
  var SHOTS = [];       /* Rama's arrows: [releaseP, kind, volley] */
  var VOLLEY = [0.420, 0.460, 0.500, 0.540];
  VOLLEY.forEach(function (w, i) { SHOTS.push([w + 0.006, 'fire', i]); SHOTS.push([w + 0.026, 'head', i]); });
  var CUT_HEADS = [0, 2, 1, 3];  /* which head index each volley cuts (0 = front-left of the lowest row) */
  var HEAD_ORDER = [9, 8, 7, 6, 5, 4, 3, 2, 1, 0];

  function timeline(S, L) {
    var p = S.p, seg = S.seg, T = {};
    T.d = smooth(seg(0.87, 0.965));         /* dawn */
    T.e = 1 - T.d;
    T.dim = smooth(seg(0.60, 0.64)) * (1 - smooth(seg(0.745, 0.76)));

    /* ravana */
    T.heads = [];
    for (var i = 0; i < 10; i++) T.heads.push(smooth(seg(0.008 + i * 0.0075, 0.034 + i * 0.0075)));
    T.armsOpen = smooth(seg(0.01, 0.10));
    T.roar = smooth(seg(0.30, 0.325)) * (1 - smooth(seg(0.395, 0.425)));
    T.ravHit = smooth(seg(0.80, 0.815));
    T.stagger = smooth(seg(0.80, 0.84));
    T.kneel = smooth(seg(0.855, 0.905));
    T.fall = smooth(seg(0.895, 0.95));
    T.dissolve = seg(0.88, 0.962);
    T.crack = smooth(seg(0.80, 0.86));
    T.ravAlpha = 1 - smooth(seg(0.958, 0.968));

    /* rama */
    var walkT = smooth(seg(0.10, 0.30));
    T.ramaStart = L.ramaStand - Math.max(L.sep * 0.55, L.W * 0.36);
    T.ramaX = lerp(T.ramaStart, L.ramaStand, walkT);
    T.walk = smooth(seg(0.10, 0.125)) * (1 - smooth(seg(0.285, 0.305)));
    T.phase = Math.PI * (T.ramaX - T.ramaStart) / (L.k * 15);
    T.aim = smooth(seg(0.31, 0.36)) * (1 - smooth(seg(0.915, 0.95)));
    T.glow = clamp(0.25 + smooth(seg(0.2, 0.3)) * 0.2 + smooth(seg(0.60, 0.74)) * 0.55, 0, 1);
    /* draw amount: quick draw/release for each battle shot, slow draw for the Brahmastra */
    var dr = 0, i2;
    for (i2 = 0; i2 < SHOTS.length; i2++) {
      var s = SHOTS[i2][0];
      if (p >= s - 0.011 && p < s) dr = Math.max(dr, (p - (s - 0.011)) / 0.011);
      else if (p >= s && p < s + 0.005) dr = Math.max(dr, 1 - (p - s) / 0.005);
    }
    var bra = smooth(seg(0.615, 0.738));
    if (p >= 0.738) bra = 1 - smooth(seg(0.738, 0.746));
    T.draw = Math.max(dr, bra);
    T.arrowNocked = (p >= 0.405 && p < 0.60) ? (dr > 0.02 ? 1 : 0) : (p >= 0.60 && p < 0.742 ? 1 : 0);
    T.bra = p >= 0.60 && p < 0.742 ? 1 : 0;
    T.braGlow = smooth(seg(0.64, 0.738)) * (1 - smooth(seg(0.80, 0.84)));
    T.wind = smooth(seg(0.30, 0.34)) * 0.5 + T.braGlow * 0.5;

    /* camera */
    var zm = track([[0, 1.0], [0.10, 1.0], [0.13, 1.0], [0.58, 1.0], [0.64, 1.0], [0.735, 1.5], [0.752, 1.05], [0.78, 1.0], [0.835, 1.0], [0.90, 1.0], [1, 1.0]], p);
    T.zoom = L.zDuel * zm;
    var mid = (L.ramaStand + L.ravX) / 2;
    var f = L.ravX;
    f = lerp(f, T.ramaX + L.sep * 0.28, smooth(seg(0.075, 0.125)));
    f = lerp(f, mid, smooth(seg(0.30, 0.36)));
    f = lerp(f, L.ramaStand + L.sep * 0.18, smooth(seg(0.60, 0.66)) * (1 - smooth(seg(0.738, 0.752))));
    f = lerp(f, lerp(mid, L.ravX, 0.55), smooth(seg(0.755, 0.80)));
    f = lerp(f, L.ravX - L.sep * 0.1, smooth(seg(0.80, 0.84)));
    f = lerp(f, mid, smooth(seg(0.89, 0.93)));
    var viewW = S.W / T.zoom;
    if (viewW >= L.WW) T.camX = -(viewW - L.WW) / 2;
    else T.camX = clamp(f - viewW / 2, 0, L.WW - viewW);
    var sh = (1 - smooth(seg(0.80, 0.885))) * smooth(seg(0.799, 0.803)) * 3.2 * L.k;
    T.shakeX = Math.sin(p * 2600) * sh + Math.sin(S.time * 0.55) * 0.35 * L.k; T.shakeY = Math.cos(p * 3100) * sh * 0.7 + Math.sin(S.time * 0.8 + 1) * 0.25 * L.k;
    return T;
  }

  /* ======================================================================
     BACKDROP
     ====================================================================== */
  function layerT(g, L, T, pf) {
    var z = T.zoom;
    g.transform(z, 0, 0, z, -T.camX * pf * z, L.fy * (1 - z));
  }

  function drawSky(g, L, T, S) {
    var W = L.W, H = L.H, e = T.e, d = T.d;
    var top = mix(C.skyTopE, C.skyTopD, d), mid = mix(C.skyMidE, C.skyMidD, d), low = mix(C.skyLowE, C.skyLowD, d);
    var gr = g.createLinearGradient(0, 0, 0, L.gTop + 6);
    gr.addColorStop(0, rgba(top, 0.62));
    gr.addColorStop(0.22, rgba(top, 0.9));
    gr.addColorStop(0.62, rgba(mid, 0.97));
    gr.addColorStop(1, rgba(low, 1));
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    /* stars, fading at dawn */
    if (d < 0.9) {
      g.fillStyle = '#ffe9d8';
      for (var i = 0; i < 34; i++) {
        var sx = hash(i * 3.7) * W, sy = hash(i * 9.1) * L.gTop * 0.55;
        g.globalAlpha = (0.15 + hash(i) * 0.5) * (1 - d) * (0.7 + 0.3 * Math.sin(S.time * 1.7 + i));
        g.fillRect(sx, sy, 1.1, 1.1);
      }
      g.globalAlpha = 1;
    }
  }

  function lightningBolt(g, x0, y0, x1, y1, seed, a, w) {
    var pts = [[x0, y0]], n = 9;
    for (var i = 1; i < n; i++) {
      var t = i / n;
      pts.push([lerp(x0, x1, t) + (hash(seed + i) - 0.5) * 24, lerp(y0, y1, t) + (hash(seed + i * 2.3) - 0.5) * 6]);
    }
    pts.push([x1, y1]);
    g.lineJoin = 'round'; g.lineCap = 'round';
    g.strokeStyle = 'rgba(170,190,255,' + (a * 0.35) + ')'; g.lineWidth = w * 3.2;
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (var j = 1; j < pts.length; j++) g.lineTo(pts[j][0], pts[j][1]); g.stroke();
    g.strokeStyle = 'rgba(245,248,255,' + a + ')'; g.lineWidth = w;
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (var j2 = 1; j2 < pts.length; j2++) g.lineTo(pts[j2][0], pts[j2][1]); g.stroke();
  }

  function flashAmount(p) {
    var f = 0;
    var W = [[0.040, 0.052, 1], [0.0525, 0.057, 0.55], [0.312, 0.322, 0.9], [0.5000, 0.506, 0.5], [0.585, 0.592, 0.7]];
    for (var i = 0; i < W.length; i++) if (p >= W[i][0] && p < W[i][1]) f = Math.max(f, W[i][2] * (1 - (p - W[i][0]) / (W[i][1] - W[i][0])));
    return f;
  }

  function drawFarLayers(g, L, T, S) {
    var H = L.H, e = T.e, d = T.d, time = S.time;
    /* clouds (slow, parallax 0.25) */
    g.save(); layerT(g, L, T, 0.25);
    var x0 = T.camX * 0.25 - 60, x1 = T.camX * 0.25 + L.W / T.zoom + 60;
    var cloudCol = mix([50, 14, 24], [255, 190, 150], d);
    var span = L.WW * 0.9 + 600;
    for (var i = 0; i < 16; i++) {
      var cx0 = hash(i * 4.3) * span;
      var cx = ((cx0 + time * (3 + hash(i) * 5)) % span) - 200;
      var cy = L.gTop * (0.12 + hash(i * 1.7) * 0.42);
      var r = L.H * (0.35 + hash(i * 2.9) * 0.5);
      if (cx + r < x0 || cx - r > x1) continue;
      g.save(); g.translate(cx, cy); g.scale(2.6, 0.5);
      var gr = g.createRadialGradient(0, 0, 0, 0, 0, r);
      gr.addColorStop(0, rgba(cloudCol, 0.42 * (0.6 + 0.4 * e)));
      gr.addColorStop(1, rgba(cloudCol, 0));
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
      g.restore();
    }
    /* lit rims on the clouds from the blood moon */
    add(g, function () {
      for (var j = 0; j < 7; j++) {
        var mx = L.ravX - L.sep * 0.7 + hash(j * 7.3) * L.sep * 1.4;
        glow(g, mx, L.gTop * (0.2 + hash(j * 2.1) * 0.3), L.H * 0.7, C.fireC, 0.09 * e);
      }
    });
    g.restore();

    /* far mountains (parallax .35) */
    g.save(); layerT(g, L, T, 0.35);
    var mcol = mix([30, 10, 22], [112, 64, 84], d);
    g.fillStyle = rgba(mcol, 0.95);
    g.beginPath(); g.moveTo(T.camX * 0.35 - 60, L.gTop + 2);
    var step = 18;
    for (var x = Math.floor((T.camX * 0.35 - 60) / step) * step; x <= T.camX * 0.35 + L.W / T.zoom + 60; x += step) {
      var hh = L.H * (0.2 + 0.2 * noise(x / 120) + 0.1 * noise(x / 37 + 9));
      g.lineTo(x, L.gTop - hh);
    }
    g.lineTo(T.camX * 0.35 + L.W / T.zoom + 60, L.gTop + 2); g.closePath(); g.fill();
    g.restore();

    /* Lanka: the golden city, aligned behind Ravana */
    g.save(); layerT(g, L, T, 0.6);
    var cl = T.camX * 0.6 - 80, cr = T.camX * 0.6 + L.W / T.zoom + 80;
    var cityCx = L.ravX - T.camX * 0.4;
    var towers = [
      [-4.6, 15, 34, 1], [-3.9, 11, 26, 2], [-3.3, 17, 42, 1], [-2.6, 12, 30, 0], [-2.0, 19, 50, 1], [-1.4, 12, 36, 2], [-0.8, 16, 28, 0],
      [0.9, 14, 32, 2], [1.5, 20, 52, 1], [2.1, 12, 30, 0], [2.7, 17, 44, 1], [3.3, 11, 28, 2], [3.9, 15, 36, 1], [4.5, 12, 26, 0]
    ];
    var unit = L.H * 0.3;
    var tcol = mix([24, 9, 18], [104, 60, 74], d);
    for (var t = 0; t < towers.length; t++) {
      var tw = towers[t];
      var tx = cityCx + tw[0] * unit, tww = tw[1] * L.H * 0.0042 * 3, thh = tw[2] * L.H * 0.0058;
      if (tx + tww < cl || tx - tww > cr) continue;
      var rimCol = mix([226, 160, 56], [255, 224, 160], d * 0.8);
      g.fillStyle = rgba(tcol, 0.97);
      g.fillRect(tx - tww / 2, L.gTop - thh, tww, thh + 2);
      /* a stepped second tier */
      g.fillRect(tx - tww * 0.34, L.gTop - thh - tww * 0.5, tww * 0.68, tww * 0.52);
      var ty = L.gTop - thh - tww * 0.5;
      /* roof: gold dome, spire or flat parapet */
      g.beginPath();
      if (tw[3] === 1) { g.moveTo(tx - tww * 0.42, ty); g.bezierCurveTo(tx - tww * 0.5, ty - tww * 0.7, tx + tww * 0.5, ty - tww * 0.7, tx + tww * 0.42, ty); }
      else if (tw[3] === 2) { g.moveTo(tx - tww * 0.38, ty); g.lineTo(tx, ty - tww * 1.25); g.lineTo(tx + tww * 0.38, ty); }
      else { g.rect(tx - tww * 0.46, ty - tww * 0.14, tww * 0.92, tww * 0.14); }
      g.fillStyle = rgba(mix([150, 100, 30], [255, 220, 150], d), 1); g.fill();
      g.strokeStyle = rgba(rimCol, 0.9); g.lineWidth = 0.9; g.stroke();
      /* golden finial */
      var top = tw[3] === 1 ? ty - tww * 0.55 : tw[3] === 2 ? ty - tww * 1.25 : ty - tww * 0.14;
      g.strokeStyle = rgba(rimCol, 0.95); g.lineWidth = 0.8;
      g.beginPath(); g.moveTo(tx, top); g.lineTo(tx, top - tww * 0.45); g.stroke();
      g.fillStyle = rgba(rimCol, 0.95); g.beginPath(); g.arc(tx, top - tww * 0.5, 0.9, 0, TAU); g.fill();
      /* lit edge */
      g.strokeStyle = rgba(rimCol, 0.45 + 0.25 * d); g.lineWidth = 0.9;
      g.beginPath(); g.moveTo(tx - tww * 0.5, L.gTop - thh); g.lineTo(tx - tww * 0.5, L.gTop + 2); g.stroke();
      /* a few warm windows */
      var rows = Math.max(1, Math.floor(thh / (L.H * 0.12)));
      for (var r = 0; r < rows; r++) {
        var wk = t * 31 + r * 7;
        if (hash(wk) < 0.3) continue;
        var wa = (0.5 + 0.5 * Math.sin(time * 1.3 + wk)) * 0.4 + 0.55;
        g.fillStyle = rgba(mix([255, 150, 50], [255, 226, 150], d), 0.9 * wa);
        g.beginPath(); g.rect(tx - tww * 0.12, L.gTop - thh + L.H * 0.06 + r * L.H * 0.12, tww * 0.24, L.H * 0.04); g.fill();
      }
    }
    g.restore();
  }

  function palmTree(g, x, baseY, h, lean, col, rim, time, seed) {
    var topX = x + lean * h, topY = baseY - h;
    g.strokeStyle = col; g.fillStyle = col; g.lineCap = 'round';
    g.lineWidth = Math.max(2.2, h * 0.07);
    g.beginPath(); g.moveTo(x, baseY); g.quadraticCurveTo(x + lean * h * 0.2, baseY - h * 0.6, topX, topY); g.stroke();
    for (var i = 0; i < 9; i++) {
      var a = -Math.PI * 0.95 + (i / 8) * Math.PI * 0.9;             /* fan, drooping at the ends */
      var len = h * (0.36 + 0.08 * hash(seed + i));
      var sway = Math.sin(time * 1.2 + seed + i) * 0.04;
      var dx = Math.cos(a + sway), dy = Math.sin(a + sway);
      var ex = topX + dx * len, ey = topY + dy * len * 0.55 + len * 0.42;
      var cx = topX + dx * len * 0.55, cy = topY + dy * len * 0.9 - len * 0.12;
      g.beginPath(); g.moveTo(topX, topY); g.quadraticCurveTo(cx, cy - 2, ex, ey); g.quadraticCurveTo(cx, cy + len * 0.14, topX, topY + 1); g.closePath(); g.fill();
    }
    if (rim) {
      g.strokeStyle = rim; g.lineWidth = 0.8;
      g.beginPath(); g.moveTo(x + 1.2, baseY); g.quadraticCurveTo(x + 1.2 + lean * h * 0.2, baseY - h * 0.6, topX + 1.2, topY); g.stroke();
    }
  }

  function drawGround(g, L, T, S) {
    var e = T.e, d = T.d;
    var top = L.gTop;
    var x0 = T.camX - 80, x1 = T.camX + L.W / T.zoom + 80;
    /* a line of palms on Rama's side, parallax 0.8 */
    g.save(); layerT(g, L, T, 0.8);
    var pcol = rgba(mix([10, 6, 12], [58, 34, 46], d), 1), prim = rgba(mix([200, 70, 40], [255, 200, 120], d), 0.45);
    var pl = T.camX * 0.8 - 40, pr = T.camX * 0.8 + L.W / T.zoom + 40;
    for (var i = -6; i < 20; i++) {
      var px = i * L.H * 1.7 + hash(i * 3.3) * L.H * 0.8;
      if (px < pl || px > pr) continue;
      if (px > L.ravX * 0.8 - L.H * 1.4) continue;
      palmTree(g, px, top + 3, L.H * (0.42 + hash(i * 1.9) * 0.28), (hash(i * 5.1) - 0.5) * 0.28, pcol, prim, S.time, i * 11);
    }
    g.restore();

    g.save(); g.transform(T.zoom, 0, 0, T.zoom, -T.camX * T.zoom, L.fy * (1 - T.zoom));
    /* ground plane */
    var gc1 = mix([34, 17, 20], [92, 58, 56], d), gc2 = mix([8, 5, 8], [40, 26, 28], d);
    var gr = g.createLinearGradient(0, top, 0, L.H);
    gr.addColorStop(0, rgba(gc1, 1)); gr.addColorStop(1, rgba(gc2, 1));
    g.fillStyle = gr; g.fillRect(x0, top, x1 - x0, L.H - top + 40);
    /* wet-sand sheen: the blood moon reflected under Ravana */
    add(g, function () {
      var sheen = g.createRadialGradient(L.ravX, top + 2, 0, L.ravX, top + 2, L.H * 1.2);
      sheen.addColorStop(0, rgba(mix(C.fireC, [255, 200, 120], d), 0.30));
      sheen.addColorStop(1, rgba(C.fireC, 0));
      g.save(); g.translate(0, top); g.scale(1, 0.18); g.translate(0, -top);
      g.fillStyle = sheen; g.fillRect(L.ravX - L.H * 1.2, top - L.H * 1.2, L.H * 2.4, L.H * 2.4);
      g.restore();
    });
    /* pebbles */
    g.fillStyle = rgba(mix([6, 4, 7], [60, 40, 40], d), 0.9);
    for (var s = 0; s < 90; s++) {
      var sx = Math.floor(x0 / 10) * 10 + s * (x1 - x0) / 90 + hash(s * 2.1) * 8;
      var sy = top + 3 + hash(s * 6.3) * (L.H - top - 5);
      g.beginPath(); g.ellipse(sx, sy, 1 + hash(s) * 2.2, 0.6 + hash(s * 3.3) * 0.9, 0, 0, TAU); g.fill();
    }
    /* top edge catching the light */
    g.fillStyle = rgba(mix([220, 80, 40], [255, 210, 130], d), 0.20);
    g.fillRect(x0, top, x1 - x0, 1);
    g.restore();
  }

  function drawFog(g, L, T, S, front) {
    var d = T.d;
    g.save(); g.transform(T.zoom, 0, 0, T.zoom, -T.camX * T.zoom * (front ? 1.15 : 0.9), L.fy * (1 - T.zoom));
    var col = mix([120, 30, 40], [255, 206, 150], d);
    var span = L.WW + 500;
    var n = front ? 5 : 7;
    for (var i = 0; i < n; i++) {
      var cx = ((hash(i * 5.3 + (front ? 40 : 0)) * span + S.time * (front ? 9 : 5) * (1 + (i % 3) * 0.3)) % span) - 150;
      var cy = L.gTop + (front ? L.gh * 0.7 : -2) + hash(i * 2.2) * 5;
      var r = L.H * (front ? 0.9 : 0.7) * (0.8 + hash(i) * 0.6);
      g.save(); g.translate(cx, cy); g.scale(3.2, front ? 0.34 : 0.26);
      var gr = g.createRadialGradient(0, 0, 0, 0, 0, r);
      gr.addColorStop(0, rgba(col, front ? 0.22 : 0.26));
      gr.addColorStop(1, rgba(col, 0));
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
      g.restore();
    }
    g.restore();
  }

  function drawMoon(g, L, T, S) {
    var d = T.d;
    var mx = L.ravX - 6 * L.k, my = L.fy - (112 - 10 * d) * L.k, r = 46 * L.k;
    add(g, function () {
      glow(g, mx, my, r * 4.2, mix(C.fireC, [255, 200, 130], d), 0.34 * (0.55 + 0.45 * T.e) + 0.18 * d);
    });
    var gr = g.createRadialGradient(mx - r * 0.25, my - r * 0.2, r * 0.1, mx, my, r);
    gr.addColorStop(0, rgba(mix([255, 138, 84], [255, 248, 222], d), 1));
    gr.addColorStop(0.7, rgba(mix([196, 52, 34], [255, 214, 150], d), 1));
    gr.addColorStop(1, rgba(mix([120, 24, 24], [255, 178, 106], d), 1));
    g.fillStyle = gr; g.beginPath(); g.arc(mx, my, r, 0, TAU); g.fill();
    /* maria */
    g.fillStyle = rgba(mix([110, 24, 22], [255, 200, 140], d), 0.28);
    g.beginPath(); g.arc(mx - r * 0.3, my - r * 0.1, r * 0.2, 0, TAU); g.arc(mx + r * 0.25, my + r * 0.3, r * 0.14, 0, TAU); g.arc(mx + r * 0.1, my - r * 0.4, r * 0.1, 0, TAU); g.fill();
  }

  /* ======================================================================
     RAVANA — ten heads, twenty arms, drawn in units, feet at (0,0)
     ====================================================================== */
  var HEADS = [];
  (function () {
    var rows = [[-103, [-18, -6, 6, 18]], [-113, [-12, 0, 12]], [-123, [-6, 6]], [-133, [0]]];
    rows.forEach(function (row, ri) { row[1].forEach(function (x) { HEADS.push({ x: x, y: row[0], row: ri }); }); });
  })();
  /* HEADS[0..3] = bottom row, [4..6] = second, [7..8] = third, [9] = crown of the pyramid */

  function weapon(g, kind, len, col, edge) {
    g.strokeStyle = col; g.fillStyle = col; g.lineCap = 'round'; g.lineWidth = 1.5;
    g.beginPath();
    switch (kind % 6) {
      case 0: g.moveTo(-2, 0); g.lineTo(len * 0.3, 0); g.stroke();
        g.beginPath(); g.moveTo(len * 0.3, 0); g.quadraticCurveTo(len * 0.75, -3.4, len, 0.6); g.lineTo(len * 0.8, 1.6); g.quadraticCurveTo(len * 0.55, -1, len * 0.3, 1); g.closePath(); g.fillStyle = edge; g.fill(); break;
      case 1: g.moveTo(0, 0); g.lineTo(len * 0.7, 0); g.stroke();
        g.beginPath(); g.arc(len * 0.86, 0, 3.4, 0, TAU); g.fillStyle = col; g.fill(); g.strokeStyle = edge; g.lineWidth = 0.7; g.stroke(); break;
      case 2: g.moveTo(0, 0); g.lineTo(len, 0); g.stroke();
        g.beginPath(); g.moveTo(len * 0.8, -3.5); g.lineTo(len * 0.8, 3.5); g.moveTo(len * 0.8, -3.5); g.lineTo(len * 1.05, -3.5); g.moveTo(len * 0.8, 3.5); g.lineTo(len * 1.05, 3.5); g.moveTo(len, 0); g.lineTo(len * 1.12, 0); g.strokeStyle = edge; g.lineWidth = 1.1; g.stroke(); break;
      case 3: g.moveTo(0, 0); g.lineTo(len * 0.8, 0); g.stroke();
        g.beginPath(); g.moveTo(len * 0.8, 0); g.lineTo(len * 1.12, 0); g.strokeStyle = edge; g.lineWidth = 1; g.stroke(); break;
      case 4: g.moveTo(0, 0); g.lineTo(len * 0.8, 0); g.stroke();
        g.beginPath(); g.moveTo(len * 0.8, -4); g.quadraticCurveTo(len * 1.1, 0, len * 0.8, 4); g.lineTo(len * 0.9, 0); g.closePath(); g.fillStyle = edge; g.fill(); break;
      default: g.beginPath(); g.arc(len * 0.5, 0, 5, 0, TAU); g.fillStyle = col; g.fill(); g.strokeStyle = edge; g.lineWidth = 1; g.stroke();
    }
  }

  function ravHead(g, hx, hy, i, T, S, o) {
    var r = 6.4;
    var sc = o.scale, glowK = o.glow;
    if (sc <= 0.01) return;
    g.save(); g.translate(hx, hy); g.scale(sc, sc); g.rotate(o.rot || 0);
    var sway = Math.sin(S.time * 1.3 + i * 1.7) * 0.04 - T.roar * 0.12;
    g.rotate(sway);
    /* neck */
    g.fillStyle = rgba(C.ravDeep, 1); g.fillRect(-2.6, r * 0.6, 5.2, 6);
    /* face */
    var fg = g.createRadialGradient(-2.2, -1.6, 0.5, 0, 0, r * 1.1);
    fg.addColorStop(0, rgba(mix(C.ravSkin, [120, 70, 60], glowK), 1));
    fg.addColorStop(1, rgba(C.ravDeep, 1));
    g.fillStyle = fg; g.beginPath(); g.ellipse(0, 0, r * 0.92, r, 0, 0, TAU); g.fill();
    /* jaw + roar */
    var jaw = 0.4 + T.roar * 1.6 + (o.mouth || 0);
    g.fillStyle = 'rgba(12,2,4,0.95)'; g.beginPath(); g.ellipse(-1.6, 3.0, 2.3, jaw, 0, 0, TAU); g.fill();
    /* mustache */
    g.strokeStyle = 'rgba(10,4,6,0.95)'; g.lineWidth = 1.1; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-1.2, 1.8); g.quadraticCurveTo(-4.8, 1.4, -6.2, 3.8); g.moveTo(-1.2, 1.8); g.quadraticCurveTo(2.4, 2.4, 3.4, 4.2); g.stroke();
    /* brow */
    g.strokeStyle = 'rgba(8,2,4,0.95)'; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(-5.6, -3.2); g.lineTo(-1.2, -1.7); g.moveTo(0.8, -1.9); g.lineTo(4.2, -3.4); g.stroke();
    /* rim light from the moon behind */
    g.strokeStyle = rgba(mix(C.ravRim, [255, 224, 160], o.dawn || 0), 0.6 * (0.5 + glowK)); g.lineWidth = 0.9;
    g.beginPath(); g.arc(0, 0, r * 0.95, -Math.PI * 0.95, -Math.PI * 0.05); g.stroke();
    /* crown */
    var cg = g.createLinearGradient(0, -r - 8, 0, -r + 2);
    cg.addColorStop(0, rgba([255, 226, 140], 1)); cg.addColorStop(1, rgba(C.goldD, 1));
    g.fillStyle = cg;
    g.beginPath(); g.moveTo(-6, -r + 2.4); g.lineTo(-5.4, -r - 3); g.lineTo(-3, -r - 0.2); g.lineTo(0, -r - 7.6); g.lineTo(3, -r - 0.2); g.lineTo(5.4, -r - 3); g.lineTo(6, -r + 2.4); g.closePath(); g.fill();
    g.fillStyle = 'rgba(230,30,40,0.95)'; g.beginPath(); g.arc(0, -r - 1.2, 1.15, 0, TAU); g.fill();
    /* eyes */
    var eyeA = o.eye;
    add(g, function () {
      glow(g, -3.1, -0.3, 4.4 + T.roar * 3, [255, 50, 24], 0.85 * eyeA);
      glow(g, 1.8, -0.5, 4.0 + T.roar * 3, [255, 50, 24], 0.7 * eyeA);
    });
    g.fillStyle = rgba(mix([255, 210, 120], [255, 250, 220], T.roar), eyeA); g.beginPath(); g.ellipse(-3.1, -0.3, 1.35, 0.8, -0.2, 0, TAU); g.ellipse(1.8, -0.5, 1.2, 0.75, 0.2, 0, TAU); g.fill();
    g.restore();
  }

  function crackPath(i) {
    var a = (-Math.PI * 0.95) + i * (Math.PI * 1.9 / 6) + (hash(i * 3.3) - 0.5) * 0.3, pts = [[0, 0]], x = 0, y = 0;
    for (var s = 0; s < 5; s++) { var l = 7 + hash(i * 7 + s) * 7; a += (hash(i * 5 + s * 2) - 0.5) * 0.9; x += Math.cos(a) * l; y += Math.sin(a) * l; pts.push([x, y]); }
    return pts;
  }

  function ravanaBody(g, L, T, S, o) {
    /* o: {eye, glow, dawn, kneel, cut:{i:{...}}} -- everything in units, feet at 0,0 */
    var time = S.time, kn = T.kneel, lift = 28 * kn;
    var armsOpen = T.armsOpen;
    var skin = mix(C.ravSkin, [86, 52, 46], o.dawn * 0.6);
    var deep = C.ravDeep;
    var rimC = mix(C.ravRim, [255, 214, 150], o.dawn);
    var breathe = Math.sin(time * 1.5) * 0.7;

    /* --- back arms (even indices) --- */
    function arms(parity) {
      for (var side = -1; side <= 1; side += 2) {
        for (var j = parity; j < 10; j += 2) {
          var base = -100 + j * 13.2;                          /* degrees, from straight up to outwards */
          var rise = T.roar * 22 + (o.throwArm === side * 100 + j ? 30 : 0);
          var th = (base - rise * (j < 5 ? 1 : 0.5)) * Math.PI / 180 + Math.sin(time * 1.1 + j * 0.9 + side) * 0.05;
          var sx = side * 24, sy = -88 + breathe * 0.4 + lift * 0.0;
          var dx = Math.cos(th) * side, dy = Math.sin(th);
          var l1 = 11.5, l2 = 12;
          var ex = sx + dx * l1, ey = sy + dy * l1;
          var bend = (j % 2 ? -1 : 1) * 0.75;
          var th2 = th + bend * (side === -1 ? 1 : 1);
          var hx = ex + Math.cos(th2) * side * l2, hy = ey + Math.sin(th2) * l2;
          limb(g, [[sx, sy], [ex, ey], [hx, hy]], 5, rgba(skin, 1), rimC, 0.4 * (0.6 + o.glow));
          /* gold armlet */
          g.strokeStyle = rgba(C.goldD, 0.95); g.lineWidth = 1.2;
          g.beginPath(); g.moveTo(sx + dx * 4.5 - dy * 2.4, sy + dy * 4.5 + dx * 2.4 * side); g.lineTo(sx + dx * 4.5 + dy * 2.4, sy + dy * 4.5 - dx * 2.4 * side); g.stroke();
          /* weapon */
          g.save(); g.translate(hx, hy); g.rotate(Math.atan2(Math.sin(th2) * 1, Math.cos(th2) * side) + (side < 0 ? 0 : 0));
          weapon(g, j + (side > 0 ? 3 : 0), 14 + (j % 3) * 3, rgba([70, 48, 44], 1), rgba(mix([230, 150, 90], [255, 236, 190], o.dawn), 0.95));
          g.restore();
        }
      }
    }
    if (armsOpen > 0.02) { g.save(); g.globalAlpha = armsOpen; arms(0); g.restore(); }

    /* --- legs --- */
    function leg(sx) {
      var hip, knee, ank;
      var standing = [[sx * 9, -52], [sx * 9, -27], [sx * 9.5, -3]];
      var kneel = sx < 0 ? [[-6, -26], [-22, -10], [-14, -2]] : [[6, -26], [16, -3], [32, -3]];
      hip = [lerp(standing[0][0], kneel[0][0], kn), lerp(standing[0][1], kneel[0][1], kn)];
      knee = [lerp(standing[1][0], kneel[1][0], kn), lerp(standing[1][1], kneel[1][1], kn)];
      ank = [lerp(standing[2][0], kneel[2][0], kn), lerp(standing[2][1], kneel[2][1], kn)];
      limb(g, [hip, knee, ank], 14, rgba(mix(skin, [96, 56, 50], 0.35), 1), rimC, 0.5 * (0.6 + o.glow));
      g.fillStyle = rgba(C.goldD, 1); g.fillRect(ank[0] - 5.4, ank[1] - 3.2, 10.8, 2.2);
      g.fillStyle = rgba(deep, 1); g.beginPath(); g.ellipse(ank[0] - 1.5, ank[1] + 1.2, 8, 2.8, 0, 0, TAU); g.fill();
    }
    leg(-1); leg(1);

    g.save(); g.translate(0, lift);
    /* --- dhoti --- */
    var dg = g.createLinearGradient(0, -56, 0, -20);
    dg.addColorStop(0, rgba(mix([110, 16, 28], [150, 70, 60], o.dawn * 0.5), 1)); dg.addColorStop(1, rgba([54, 6, 14], 1));
    g.fillStyle = dg;
    g.beginPath(); g.moveTo(-17, -57); g.lineTo(17, -57); g.quadraticCurveTo(22, -38, 19, -20 + Math.sin(time * 2) * 0.8);
    g.quadraticCurveTo(10, -16, 0, -20); g.quadraticCurveTo(-10, -16, -19, -20 + Math.sin(time * 2 + 1) * 0.8); g.quadraticCurveTo(-22, -38, -17, -57); g.closePath(); g.fill();
    g.strokeStyle = rgba(C.gold, 0.85); g.lineWidth = 1.2; g.beginPath(); g.moveTo(-19, -21); g.quadraticCurveTo(-10, -16, 0, -20); g.quadraticCurveTo(10, -16, 19, -21); g.stroke();
    /* --- torso --- */
    var tg = g.createLinearGradient(-26, 0, 26, 0);
    tg.addColorStop(0, rgba(mix(skin, rimC, 0.12), 1)); tg.addColorStop(0.5, rgba(skin, 1)); tg.addColorStop(1, rgba(deep, 1));
    g.fillStyle = tg;
    g.beginPath(); g.moveTo(-15, -56); g.lineTo(15, -56); g.quadraticCurveTo(24, -74, 26, -90); g.quadraticCurveTo(0, -96 + breathe, -26, -90); g.quadraticCurveTo(-24, -74, -15, -56); g.closePath(); g.fill();
    /* belt + medallion */
    g.fillStyle = rgba(C.goldD, 1); g.fillRect(-16, -59, 32, 4.2);
    g.fillStyle = rgba(C.gold, 1); g.beginPath(); g.arc(0, -57, 3.2, 0, TAU); g.fill();
    /* golden chest plate */
    var pg = g.createLinearGradient(0, -92, 0, -66);
    pg.addColorStop(0, rgba([255, 214, 120], 1)); pg.addColorStop(1, rgba(C.goldD, 1));
    g.fillStyle = pg;
    g.beginPath(); g.moveTo(-17, -90); g.quadraticCurveTo(-8, -70, 0, -74); g.quadraticCurveTo(8, -70, 17, -90); g.quadraticCurveTo(0, -94 + breathe, -17, -90); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(70,40,12,0.8)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(0, -92); g.lineTo(0, -75); g.stroke();
    /* the navel: where the nectar of immortality is kept */
    var nav = 0.3 + 0.2 * Math.sin(time * 2.4) + T.ravHit * 0.8;
    add(g, function () { glow(g, 0, -63, 7 + T.crack * 10, [255, 70, 40], clamp(nav, 0, 1) * (1 - T.dissolve * 0.5)); });
    g.fillStyle = 'rgba(30,6,8,0.9)'; g.beginPath(); g.arc(0, -63, 1.3, 0, TAU); g.fill();
    /* rim on shoulders */
    g.strokeStyle = rgba(rimC, 0.5 * (0.6 + o.glow)); g.lineWidth = 1;
    g.beginPath(); g.moveTo(-26, -90); g.quadraticCurveTo(-24, -74, -15, -57); g.stroke();
    /* pauldrons */
    for (var s = -1; s <= 1; s += 2) {
      g.fillStyle = rgba(C.goldD, 1); g.beginPath(); g.arc(s * 25, -89, 8.2, 0, TAU); g.fill();
      g.fillStyle = rgba([255, 214, 120], 0.9); g.beginPath(); g.arc(s * 24.4, -90, 5.2, 0, TAU); g.fill();
      g.fillStyle = 'rgba(180,20,30,0.95)'; g.beginPath(); g.arc(s * 24.4, -90, 1.8, 0, TAU); g.fill();
      g.fillStyle = rgba(C.goldD, 1); g.beginPath(); g.moveTo(s * 29, -94); g.lineTo(s * 34, -100); g.lineTo(s * 32, -90); g.closePath(); g.fill();
    }
    /* front arms (odd) */
    if (armsOpen > 0.02) { g.save(); g.globalAlpha = armsOpen; arms(1); g.restore(); }
    g.restore();                                           /* lift */

    /* --- heads, upper rows first so lower rows overlap them --- */
    for (var hi = 9; hi >= 0; hi--) {
      var H = HEADS[hi], st = o.head[hi];
      if (!st) continue;
      ravHead(g, H.x, H.y + lift * 0.35 + st.dy, hi, T, S, st);
    }

    /* --- cracks of light --- */
    if (T.crack > 0.01) {
      add(g, function () {
        g.lineCap = 'round'; g.lineJoin = 'round';
        for (var ci = 0; ci < 7; ci++) {
          var cp = crackPath(ci), len = cp.length, reach = T.crack * (len - 1);
          g.beginPath(); g.moveTo(cp[0][0], cp[0][1] - 63 + lift);
          for (var q = 1; q < len; q++) {
            var f = clamp(reach - (q - 1), 0, 1);
            if (f <= 0) break;
            g.lineTo(lerp(cp[q - 1][0], cp[q][0], f), lerp(cp[q - 1][1], cp[q][1], f) - 63 + lift);
          }
          g.strokeStyle = 'rgba(255,170,60,0.4)'; g.lineWidth = 3.6; g.stroke();
          g.strokeStyle = 'rgba(255,236,170,0.95)'; g.lineWidth = 1.1; g.stroke();
        }
      });
    }
  }

  function ravanaWorld(L, T) {
    /* world-space position/orientation of Ravana (so FX can anchor to him) */
    var stag = T.stagger * 7 * L.k - T.fall * 0 + T.fall * 18 * L.k;
    return { x: L.ravX + stag, y: L.fy, k: L.k };
  }

  /* ======================================================================
     RAMA
     ====================================================================== */
  function drawRama(g, L, T, S, o) {
    /* returns world anchors for arrows */
    var k = L.k, time = S.time, ph = T.phase, walk = T.walk;
    g.save(); g.translate(o.x, L.fy); g.scale(k, k);
    var out = {};
    var aim = T.aim, draw = T.draw;
    var bob = Math.abs(Math.sin(ph)) * 2.2 * walk;
    var lean = lerp(0.5 * walk, 3.2, aim) + T.braGlow * 1.5;
    var hip = [lerp(-1, -2.5, aim), -45 - bob + aim * 4];
    var sh = [hip[0] + lean + 1, hip[1] - 28];

    /* aura */
    add(g, function () {
      glow(g, sh[0], sh[1] - 4, 52 + T.braGlow * 28, [140, 200, 255], 0.20 * T.glow);
      glow(g, sh[0], sh[1] - 4, 30, C.fireA, 0.14 * T.braGlow);
    });

    /* quiver (behind) */
    g.save(); g.translate(sh[0] - 5, sh[1] + 2); g.rotate(-0.5);
    g.fillStyle = 'rgba(90,50,24,1)'; g.fillRect(-3, -4, 6, 24);
    g.strokeStyle = rgba(C.gold, 1); g.lineWidth = 0.9;
    for (var q = -1; q <= 1; q++) { g.beginPath(); g.moveTo(q * 1.8, -4); g.lineTo(q * 2.4, -12); g.stroke(); g.fillStyle = 'rgba(240,230,210,0.95)'; g.fillRect(q * 1.8 - 0.9, -12, 1.8, 3.4); }
    g.restore();

    /* legs */
    var stance = [[13, 0], [-11, 0]];
    for (var li = 0; li < 2; li++) {
      var a = ph + li * Math.PI;
      var wx = hip[0] + 12 * Math.sin(a), wy = -Math.max(0, Math.cos(a)) * 8;
      var ax = lerp(stance[li][0], wx, walk), ay = lerp(stance[li][1], wy, walk);
      var knee = ik(hip[0] + (li ? -3 : 3), hip[1], ax, ay - 3, 22, 23, -1);
      limb(g, [[hip[0] + (li ? -3 : 3), hip[1]], knee, [ax, ay - 3]], 7.4, rgba(C.ramaSkin, 1), C.ramaRim, 0.35);
      g.fillStyle = rgba(C.goldD, 1); g.fillRect(ax - 3.6, ay - 6.4, 7.2, 1.6);
      g.fillStyle = 'rgba(70,40,20,1)'; g.beginPath(); g.ellipse(ax + 1.5, ay - 1.2, 5.2, 2, 0, 0, TAU); g.fill();
      if (li === 0) out.kneeA = knee;
    }
    /* dhoti */
    var wvx = Math.sin(time * 2.6) * 1.2 + Math.sin(ph) * 3 * walk + T.wind * 3;
    g.fillStyle = rgba([238, 176, 40], 1);
    g.beginPath(); g.moveTo(hip[0] - 8, hip[1] - 3); g.lineTo(hip[0] + 8, hip[1] - 3);
    g.quadraticCurveTo(hip[0] + 11, hip[1] + 12, hip[0] + 8 + wvx * 0.4, hip[1] + 24); g.lineTo(hip[0] - 10 + wvx, hip[1] + 25);
    g.quadraticCurveTo(hip[0] - 11, hip[1] + 10, hip[0] - 8, hip[1] - 3); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(160,100,10,0.55)'; g.lineWidth = 0.8;
    g.beginPath(); g.moveTo(hip[0] - 1, hip[1] - 2); g.lineTo(hip[0] - 1 + wvx * 0.3, hip[1] + 24); g.moveTo(hip[0] + 4, hip[1] - 2); g.lineTo(hip[0] + 5 + wvx * 0.3, hip[1] + 22); g.stroke();
    g.fillStyle = rgba(C.gold, 1); g.fillRect(hip[0] - 8, hip[1] - 4.5, 16, 2.6);
    /* torso */
    var tg = g.createLinearGradient(sh[0] - 9, 0, sh[0] + 9, 0);
    tg.addColorStop(0, rgba(C.ramaDeep, 1)); tg.addColorStop(0.6, rgba(C.ramaSkin, 1)); tg.addColorStop(1, rgba(mix(C.ramaSkin, C.ramaRim, 0.28), 1));
    g.fillStyle = tg;
    g.beginPath(); g.moveTo(hip[0] - 6.5, hip[1] - 3); g.lineTo(hip[0] + 6.5, hip[1] - 3); g.quadraticCurveTo(sh[0] + 9, hip[1] - 16, sh[0] + 8.5, sh[1]); g.lineTo(sh[0] - 8, sh[1]); g.quadraticCurveTo(sh[0] - 8, hip[1] - 14, hip[0] - 6.5, hip[1] - 3); g.closePath(); g.fill();
    /* garland + necklace */
    g.strokeStyle = 'rgba(255,240,225,0.9)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(sh[0] - 7, sh[1] + 1); g.quadraticCurveTo(sh[0] + 1, sh[1] + 16, sh[0] + 8, sh[1] + 2); g.stroke();
    g.strokeStyle = rgba(C.gold, 1); g.lineWidth = 0.9; g.beginPath(); g.moveTo(sh[0] - 5, sh[1]); g.quadraticCurveTo(sh[0] + 1, sh[1] + 8, sh[0] + 6, sh[1]); g.stroke();
    /* angavastra (scarf), streaming back in the wind */
    var sw = 6 + T.wind * 12 + Math.sin(time * 3.1) * 1.4 + Math.sin(ph) * 2 * walk;
    g.strokeStyle = 'rgba(240,184,60,0.95)'; g.lineWidth = 2.4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(sh[0] - 2, sh[1] - 1); g.bezierCurveTo(sh[0] - 6, sh[1] + 6 + Math.sin(time * 3) * 1.5, sh[0] - 5 - sw * 0.8, sh[1] + 12, sh[0] - 9 - sw * 1.2, sh[1] + 22 + Math.sin(time * 2.4) * 2.5); g.stroke();
    g.strokeStyle = 'rgba(255,230,150,0.55)'; g.lineWidth = 0.9;
    g.beginPath(); g.moveTo(sh[0] - 2, sh[1] - 2); g.bezierCurveTo(sh[0] - 6, sh[1] + 5, sh[0] - 5 - sw * 0.8, sh[1] + 11, sh[0] - 9 - sw * 1.2, sh[1] + 21 + Math.sin(time * 2.4) * 2.5); g.stroke();

    /* ---- the bow arm and draw arm ---- */
    var tgtX = (o.targetX - o.x) / k, tgtY = (o.targetY - L.fy) / k;
    var aimAng = Math.atan2(tgtY - (sh[1] - 2), tgtX - sh[0]);
    aimAng = clamp(aimAng, -0.5, 0.2);
    var dirx = Math.cos(aimAng), diry = Math.sin(aimAng);
    var carryB = [sh[0] + 6, sh[1] + 20];
    var armLen = 25;
    var aimB = [sh[0] + dirx * armLen, sh[1] - 1 + diry * armLen];
    var B = [lerp(carryB[0], aimB[0], aim), lerp(carryB[1], aimB[1], aim)];
    var bowAng = lerp(-1.25, aimAng, aim);
    var bdx = Math.cos(bowAng), bdy = Math.sin(bowAng);
    var nx = -bdy, ny = bdx;                                /* perpendicular to aim */
    var BL = 27, bulge = 9 * (1 - draw * 0.38);
    var tipA = [B[0] + nx * BL - bdx * draw * 6, B[1] + ny * BL - bdy * draw * 6];
    var tipB = [B[0] - nx * BL - bdx * draw * 6, B[1] - ny * BL - bdy * draw * 6];
    var relaxMid = [(tipA[0] + tipB[0]) / 2, (tipA[1] + tipB[1]) / 2];
    var pullD = [B[0] - bdx * 30 * draw, B[1] - bdy * 30 * draw];
    var D = [lerp(relaxMid[0], pullD[0], draw), lerp(relaxMid[1], pullD[1], draw)];
    D = aim > 0.02 ? [lerp(sh[0] + 3, D[0], aim), lerp(sh[1] + 12, D[1], aim)] : [sh[0] + 3, sh[1] + 12];
    /* front (bow) arm */
    var elbowB = ik(sh[0], sh[1] - 1, B[0], B[1], 13, 13, 1);
    limb(g, [[sh[0], sh[1] - 1], elbowB, B], 5.2, rgba(C.ramaSkin, 1), C.ramaRim, 0.45);
    g.strokeStyle = rgba(C.gold, 1); g.lineWidth = 1.1; g.beginPath(); g.arc(elbowB[0] * 0.5 + sh[0] * 0.5, elbowB[1] * 0.5 + sh[1] * 0.5, 2.2, 0, TAU); g.stroke();

    /* bow */
    var bowCol = rgba([120, 70, 28], 1);
    g.lineCap = 'round';
    g.strokeStyle = bowCol; g.lineWidth = 2.4;
    g.beginPath(); g.moveTo(tipA[0], tipA[1]); g.quadraticCurveTo(B[0] + bdx * bulge * 2, B[1] + bdy * bulge * 2, tipB[0], tipB[1]); g.stroke();
    g.strokeStyle = rgba(C.gold, 0.9); g.lineWidth = 0.9;
    g.beginPath(); g.moveTo(tipA[0], tipA[1]); g.quadraticCurveTo(B[0] + bdx * bulge * 2, B[1] + bdy * bulge * 2, tipB[0], tipB[1]); g.stroke();
    /* string */
    g.strokeStyle = 'rgba(250,240,220,0.9)'; g.lineWidth = 0.7;
    g.beginPath(); g.moveTo(tipA[0], tipA[1]); g.lineTo(D[0], D[1]); g.lineTo(tipB[0], tipB[1]); g.stroke();
    /* nocked arrow */
    var arrowLen = 36;
    if (o.nocked) {
      var tipX = B[0] + bdx * 8, tipY = B[1] + bdy * 8;
      var tailX = tipX - bdx * arrowLen, tailY = tipY - bdy * arrowLen;
      var bra = o.bra;
      if (bra > 0.01) add(g, function () {
        glow(g, tipX, tipY, 16 + 12 * bra, C.fireA, 0.85 * bra);
        glow(g, (tipX + tailX) / 2, (tipY + tailY) / 2, 26, C.fireB, 0.28 * bra);
      });
      g.strokeStyle = bra > 0.01 ? rgba(mix([220, 190, 120], [255, 250, 220], bra), 1) : 'rgba(225,200,150,1)';
      g.lineWidth = bra > 0.01 ? 1.9 : 1.3;
      g.beginPath(); g.moveTo(tailX, tailY); g.lineTo(tipX, tipY); g.stroke();
      g.fillStyle = bra > 0.01 ? 'rgba(255,248,220,1)' : 'rgba(210,210,220,1)';
      g.beginPath(); g.moveTo(tipX + bdx * 5, tipY + bdy * 5); g.lineTo(tipX - bdx * 1 + nx * 2.2, tipY - bdy * 1 + ny * 2.2); g.lineTo(tipX - bdx * 1 - nx * 2.2, tipY - bdy * 1 - ny * 2.2); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 1.4;
      g.beginPath(); g.moveTo(tailX, tailY); g.lineTo(tailX + bdx * 5 + nx * 2, tailY + bdy * 5 + ny * 2); g.moveTo(tailX, tailY); g.lineTo(tailX + bdx * 5 - nx * 2, tailY + bdy * 5 - ny * 2); g.stroke();
    }
    /* draw arm */
    var elbowD = ik(sh[0], sh[1] - 1, D[0], D[1], 12, 12, -1);
    limb(g, [[sh[0], sh[1] - 1], elbowD, D], 5, rgba(C.ramaSkin, 1), C.ramaRim, 0.35);
    g.fillStyle = rgba(C.ramaSkin, 1); g.beginPath(); g.arc(D[0], D[1], 2.5, 0, TAU); g.fill();
    g.fillStyle = rgba(C.ramaSkin, 1); g.beginPath(); g.arc(B[0], B[1], 2.8, 0, TAU); g.fill();

    /* head */
    var hd = [sh[0] + 3.5 + aim * 0.5, sh[1] - 10.5];
    g.fillStyle = rgba(C.ramaSkin, 1); g.fillRect(hd[0] - 2.6, sh[1] - 4, 5.2, 6);
    /* hair bun */
    g.fillStyle = 'rgba(14,16,30,1)'; g.beginPath(); g.ellipse(hd[0] - 1.6, hd[1] - 1.2, 7.8, 8.4, 0, 0, TAU); g.fill();
    g.beginPath(); g.arc(hd[0] - 3, hd[1] - 9.4, 4.2, 0, TAU); g.fill();
    var fg = g.createRadialGradient(hd[0] + 2.4, hd[1] - 1.6, 0.5, hd[0] + 1, hd[1], 8.2);
    fg.addColorStop(0, rgba(mix(C.ramaSkin, [200, 150, 120], 0.6), 1)); fg.addColorStop(0.45, rgba(mix(C.ramaSkin, C.ramaRim, 0.3), 1)); fg.addColorStop(1, rgba(C.ramaDeep, 1));
    g.fillStyle = fg; g.beginPath(); g.ellipse(hd[0] + 1, hd[1], 6.6, 7.8, 0, 0, TAU); g.fill();
    /* face */
    g.fillStyle = 'rgba(255,255,255,0.95)'; g.beginPath(); g.ellipse(hd[0] + 3.5, hd[1] - 0.6, 1.5, 0.9, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(10,10,20,1)'; g.beginPath(); g.arc(hd[0] + 4.1, hd[1] - 0.6, 0.65, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(10,12,28,0.95)'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(hd[0] + 1.6, hd[1] - 2.4); g.lineTo(hd[0] + 5.4, hd[1] - 2.2); g.stroke();
    g.strokeStyle = 'rgba(20,24,50,0.8)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(hd[0] + 6.6, hd[1] + 0.4); g.lineTo(hd[0] + 7.4, hd[1] + 1.8); g.lineTo(hd[0] + 6.2, hd[1] + 2.2); g.stroke();
    g.beginPath(); g.moveTo(hd[0] + 3, hd[1] + 4); g.lineTo(hd[0] + 5.6, hd[1] + 4); g.stroke();
    g.fillStyle = 'rgba(220,40,40,0.95)'; g.beginPath(); g.arc(hd[0] + 3.2, hd[1] - 4.6, 0.8, 0, TAU); g.fill();
    /* rim light from Ravana's moon on the face */
    g.strokeStyle = rgba(mix([255, 120, 70], C.ramaRim, T.braGlow), 0.7); g.lineWidth = 0.9;
    g.beginPath(); g.arc(hd[0] + 1, hd[1], 6.9, -1.0, 0.8); g.stroke();
    /* ear and ring */
    g.fillStyle = rgba(C.ramaSkin, 1); g.beginPath(); g.ellipse(hd[0] - 2.4, hd[1] + 0.8, 1.2, 2, 0, 0, TAU); g.fill();
    g.fillStyle = rgba(C.gold, 1); g.beginPath(); g.arc(hd[0] - 2.4, hd[1] + 3, 1.1, 0, TAU); g.fill();
    /* mukut */
    var kg = g.createLinearGradient(0, hd[1] - 16, 0, hd[1] - 7);
    kg.addColorStop(0, 'rgba(255,238,160,1)'); kg.addColorStop(1, rgba(C.goldD, 1));
    g.fillStyle = kg;
    g.beginPath(); g.moveTo(hd[0] - 6.4, hd[1] - 6); g.lineTo(hd[0] - 5.4, hd[1] - 10.5); g.lineTo(hd[0] - 2.6, hd[1] - 8.2); g.lineTo(hd[0] + 0.6, hd[1] - 16.4);
    g.lineTo(hd[0] + 3.6, hd[1] - 8.2); g.lineTo(hd[0] + 6.2, hd[1] - 10.4); g.lineTo(hd[0] + 7, hd[1] - 6); g.closePath(); g.fill();
    g.fillStyle = 'rgba(210,30,50,1)'; g.beginPath(); g.arc(hd[0] + 0.6, hd[1] - 9.4, 1.2, 0, TAU); g.fill();
    add(g, function () { glow(g, hd[0] + 0.6, hd[1] - 11, 12, C.fireA, 0.30 + 0.45 * T.braGlow); });

    out.bowW = [o.x + B[0] * k, L.fy + B[1] * k];
    out.tipW = [o.x + (B[0] + bdx * 8) * k, L.fy + (B[1] + bdy * 8) * k];
    out.dir = [bdx, bdy];
    out.headW = [o.x + hd[0] * k, L.fy + hd[1] * k];
    out.chestW = [o.x + sh[0] * k, L.fy + (sh[1] + 8) * k];
    g.restore();
    return out;
  }

  /* ======================================================================
     PROJECTILES + FX (world space)
     ====================================================================== */
  function fireball(g, x, y, r, a, S) {
    add(g, function () {
      glow(g, x, y, r * 3.2, C.fireB, 0.55 * a);
      glow(g, x, y, r * 1.5, C.fireA, 0.9 * a);
    });
    g.fillStyle = rgba([255, 244, 200], a); g.beginPath(); g.arc(x, y, r * 0.5, 0, TAU); g.fill();
  }
  function trail(g, pts, r, col, a) {
    add(g, function () {
      for (var i = 0; i < pts.length; i++) {
        var t = 1 - i / pts.length;
        glow(g, pts[i][0] + (hash(i * 3.1) - 0.5) * r * 0.7, pts[i][1] + (hash(i * 5.7) - 0.5) * r * 0.7, r * (0.4 + t * 0.9), col, a * t * 0.8);
      }
    });
  }
  function arrowSprite(g, x, y, ang, len, col, a, thick) {
    g.save(); g.translate(x, y); g.rotate(ang);
    g.strokeStyle = rgba(col, a); g.lineWidth = thick; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-len, 0); g.lineTo(0, 0); g.stroke();
    g.fillStyle = rgba([255, 250, 230], a); g.beginPath(); g.moveTo(thick * 3.4, 0); g.lineTo(-thick * 0.5, thick * 1.7); g.lineTo(-thick * 0.5, -thick * 1.7); g.closePath(); g.fill();
    g.restore();
  }
  function burst(g, x, y, t, r, col, seed, n) {
    /* t: 0..1 age. sparks fly out, a flash ring expands */
    if (t <= 0 || t >= 1) return;
    add(g, function () {
      glow(g, x, y, r * (0.6 + t * 2.2), col, 0.8 * (1 - t));
      g.lineWidth = 1.2;
      for (var i = 0; i < n; i++) {
        var a = hash(seed + i * 1.7) * TAU, sp = r * (0.7 + hash(seed + i * 3.1) * 1.7) * smooth(t);
        var px = x + Math.cos(a) * sp, py = y + Math.sin(a) * sp * 0.8 + t * t * r * 0.7;
        g.fillStyle = rgba([255, 214, 130], (1 - t) * 0.95);
        g.fillRect(px - 0.7, py - 0.7, 1.5, 1.5);
      }
      g.strokeStyle = rgba(col, (1 - t) * 0.6); g.beginPath(); g.arc(x, y, r * (0.3 + t * 1.4), 0, TAU); g.stroke();
    });
  }

  function drawProjectiles(g, L, T, S, rama, rav) {
    var p = S.p, k = L.k;
    var rx = rav.x, ry = rav.y;
    var hand = [rx - 36 * k, ry - 92 * k];                       /* where Ravana throws from */
    var target = [rama.chestW[0] + 4 * k, rama.chestW[1]];

    /* ---------- battle volleys ---------- */
    for (var v = 0; v < VOLLEY.length; v++) {
      var w0 = VOLLEY[v];
      if (p < w0 || p > w0 + 0.075) continue;
      /* fireball */
      var meet = [lerp(hand[0], target[0], 0.55), lerp(hand[1], target[1], 0.55) - 8 * k];
      var fq = S.p < w0 + 0.021 ? (p - w0) / 0.021 : 1;
      if (p < w0 + 0.021) {
        var fx = lerp(hand[0], meet[0], fq), fy = lerp(hand[1], meet[1], fq) - Math.sin(fq * Math.PI) * 10 * k;
        var pts = [];
        for (var q = 1; q <= 14; q++) { var tq = Math.max(0, fq - q * 0.03); pts.push([lerp(hand[0], meet[0], tq), lerp(hand[1], meet[1], tq) - Math.sin(tq * Math.PI) * 10 * k]); }
        trail(g, pts, 5.5 * k, C.fireB, 0.75);
        fireball(g, fx, fy, 6 * k, 1, S);
      }
      /* Rama's intercepting arrow */
      var s1 = w0 + 0.006, a1 = (p - s1) / 0.014;
      if (a1 > 0 && a1 < 1) {
        var ax = lerp(rama.tipW[0], meet[0], a1), ay = lerp(rama.tipW[1], meet[1], a1);
        var ang = Math.atan2(meet[1] - rama.tipW[1], meet[0] - rama.tipW[0]);
        add(g, function () { glow(g, ax, ay, 8 * k, C.fireA, 0.5); });
        arrowSprite(g, ax, ay, ang, 18 * k, [255, 226, 160], 1, 1.4 * k);
      }
      burst(g, meet[0], meet[1], (p - (w0 + 0.021)) / 0.034, 12 * k, C.fireB, v * 13, 14);
      /* second arrow: cuts a head */
      var hi = CUT_HEADS[v], H = HEADS[hi];
      var headW = [rx + H.x * k, ry + H.y * k];
      var s2 = w0 + 0.026, a2 = (p - s2) / 0.012;
      if (a2 > 0 && a2 < 1) {
        var bx = lerp(rama.tipW[0], headW[0], a2), by = lerp(rama.tipW[1], headW[1], a2);
        var bang = Math.atan2(headW[1] - rama.tipW[1], headW[0] - rama.tipW[0]);
        add(g, function () { glow(g, bx, by, 8 * k, C.fireA, 0.5); });
        arrowSprite(g, bx, by, bang, 18 * k, [255, 226, 160], 1, 1.4 * k);
      }
      burst(g, headW[0], headW[1], (p - (w0 + 0.038)) / 0.03, 9 * k, C.fireA, v * 29 + 5, 10);
    }

    /* ---------- the Brahmastra ---------- */
    var f0 = 0.744, f1 = 0.800;
    var navel = [rx + 0 * k, ry - 63 * k];
    if (p >= f0 && p < f1) {
      var u = (p - f0) / (f1 - f0), ue = u * u * (3 - 2 * u * 0.2);   /* eases in fast */
      ue = 1 - Math.pow(1 - u, 1.6);
      var from = rama.tipW;
      var bx2 = lerp(from[0], navel[0], ue), by2 = lerp(from[1], navel[1], ue);
      var bang2 = Math.atan2(navel[1] - from[1], navel[0] - from[0]);
      var pts2 = [];
      for (var q2 = 1; q2 <= 46; q2++) {
        var tq2 = Math.max(0, ue - q2 * 0.018);
        pts2.push([lerp(from[0], navel[0], tq2), lerp(from[1], navel[1], tq2)]);
      }
      trail(g, pts2, 9 * k, C.fireB, 0.8);
      trail(g, pts2.slice(0, 24), 5 * k, C.fireA, 0.9);
      /* streak */
      add(g, function () {
        var sx0 = pts2[pts2.length - 1][0], sy0 = pts2[pts2.length - 1][1];
        var lg = g.createLinearGradient(sx0, sy0, bx2, by2);
        lg.addColorStop(0, 'rgba(255,160,60,0)'); lg.addColorStop(1, 'rgba(255,244,200,0.95)');
        g.strokeStyle = lg; g.lineWidth = 3.2 * k; g.lineCap = 'round';
        g.beginPath(); g.moveTo(sx0, sy0); g.lineTo(bx2, by2); g.stroke();
        glow(g, bx2, by2, 22 * k, C.fireA, 0.95);
        glow(g, bx2, by2, 60 * k, C.fireB, 0.25);
      });
      arrowSprite(g, bx2, by2, bang2, 32 * k, [255, 244, 210], 1, 2 * k);
    }

    /* impact: flash, ring, embers */
    if (p >= f1 && p < 0.90) {
      var ti = (p - f1) / 0.10;
      add(g, function () {
        glow(g, navel[0], navel[1], L.H * (0.5 + 2.2 * ti), [255, 236, 190], 0.9 * (1 - smooth(ti * 1.6)));
        g.strokeStyle = 'rgba(255,230,170,' + (0.7 * (1 - ti)) + ')'; g.lineWidth = 2.2 * k * (1 - ti) + 0.5;
        g.save(); g.translate(navel[0], navel[1]); g.scale(1, 0.55); g.beginPath(); g.arc(0, 0, L.H * 1.6 * smooth(ti), 0, TAU); g.stroke(); g.restore();
      });
      /* ground shockwave that rolls toward Rama */
      var sw = smooth(clamp((p - f1) / 0.07, 0, 1));
      g.save(); g.globalCompositeOperation = 'lighter';
      var swx = navel[0] - sw * L.sep * 1.1;
      var sg = g.createLinearGradient(swx - 30 * k, 0, swx + 30 * k, 0);
      sg.addColorStop(0, 'rgba(255,200,120,0)'); sg.addColorStop(0.7, 'rgba(255,214,150,' + (0.35 * (1 - sw)) + ')'); sg.addColorStop(1, 'rgba(255,200,120,0)');
      g.fillStyle = sg; g.fillRect(swx - 30 * k, L.gTop - 2, 60 * k, L.gh);
      g.restore();
    }
    /* the arrow, still lodged in his navel for a moment */
    if (p >= f1 && p < 0.88) {
      add(g, function () { glow(g, navel[0], navel[1], 12 * k, C.fireA, 0.8 * (1 - seg01(p, 0.80, 0.88))); });
    }
  }
  function seg01(p, a, b) { return clamp((p - a) / (b - a), 0, 1); }

  /* ---------- the challenge: a dark shockwave from Ravana's roar ------------ */
  function drawRoarWave(g, L, T, S, rav) {
    var p = S.p;
    if (p < 0.318 || p > 0.40) return;
    var u = (p - 0.318) / 0.082;
    var x = rav.x - u * L.sep * 1.05;
    g.save();
    var gr = g.createLinearGradient(x - 40 * L.k, 0, x + 6 * L.k, 0);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.75, 'rgba(10,0,6,' + (0.35 * (1 - u)) + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(x - 40 * L.k, 0, 46 * L.k, L.H);
    g.globalCompositeOperation = 'lighter';
    g.strokeStyle = 'rgba(255,90,50,' + (0.35 * (1 - u)) + ')'; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(x, L.H * 0.25); g.quadraticCurveTo(x - 10 * L.k, L.H * 0.55, x, L.gTop + L.gh * 0.5); g.stroke();
    g.restore();
  }

  /* ---------- embers rising off the dying demon -------------------------------- */
  function drawEmbers(g, L, T, S, rav) {
    var p = S.p, k = L.k;
    var dis = T.dissolve;
    if (p < 0.8) return;
    add(g, function () {
      for (var i = 0; i < 120; i++) {
        var t0 = 0.80 + hash(i * 3.7) * 0.15;
        var age = (p - t0) / 0.12;
        if (age <= 0 || age >= 1) continue;
        var lx = (hash(i * 1.9) - 0.5) * 44, ly = -20 - hash(i * 5.3) * 120;
        var fallRot = T.fall * 1.45;
        var cx = Math.cos(fallRot) * lx - Math.sin(fallRot) * ly, cy = Math.sin(fallRot) * lx + Math.cos(fallRot) * ly;
        var x = rav.x + cx * k + (hash(i * 8.1) - 0.5) * 20 * k * age + Math.sin(S.time * 2 + i) * 1.5 * age;
        var y = rav.y + cy * k - age * (30 + hash(i * 2.2) * 60) * k;
        var a = (1 - age) * (0.4 + 0.6 * hash(i));
        g.fillStyle = rgba(mix(C.fireA, C.fireC, age), a);
        var sz = (0.9 + hash(i * 6.1) * 1.4) * (1 - age * 0.6);
        g.fillRect(x - sz / 2, y - sz / 2, sz, sz);
        if (hash(i) > 0.7) glow(g, x, y, 4 * k * (1 - age), C.fireB, 0.35 * a);
      }
    });
  }

  /* ---------- diyas: the lamps that light as the darkness lifts -------------- */
  function drawDiyas(g, L, T, S) {
    var p = S.p, n = 0;
    var light = seg01(p, 0.90, 0.972);
    var cel = S.celebrate ? 1 : 0;
    if (light <= 0 && !cel) return;
    var sp = L.H * 0.62, size = L.H * 0.085;
    var x0 = T.camX - 20, x1 = T.camX + L.W / T.zoom + 20;
    var y = L.gTop + L.gh * 0.52;
    for (var i = Math.floor(x0 / sp); i * sp < x1; i++) {
      var x = i * sp + (hash(i * 4.1) - 0.5) * sp * 0.25;
      var yy = y + (hash(i * 7.7) - 0.5) * L.gh * 0.28;
      var dist = Math.abs(x - L.ravX) / Math.max(L.ravX, L.WW - L.ravX);
      var on = cel ? 1 : smooth((light - dist * 0.8) / 0.2);
      /* dish */
      g.fillStyle = rgba([150, 66, 30], 1); g.beginPath(); g.ellipse(x, yy, size, size * 0.42, 0, 0, Math.PI); g.fill();
      g.fillStyle = rgba([110, 44, 20], 1); g.beginPath(); g.ellipse(x, yy, size, size * 0.3, 0, Math.PI, TAU); g.fill();
      g.fillStyle = rgba([60, 24, 12], 1); g.beginPath(); g.ellipse(x, yy - 0.5, size * 0.78, size * 0.2, 0, 0, TAU); g.fill();
      if (on <= 0.01) continue;
      var fl = 0.78 + 0.22 * Math.sin(S.time * (6 + hash(i) * 4) + i * 2.1) + 0.1 * Math.sin(S.time * 13 + i);
      add(g, function () {
        glow(g, x, yy - size * 0.7, size * 6.2 * on, C.fireB, 0.30 * on * fl);
        glow(g, x, yy - size * 0.7, size * 2.4 * on, C.fireA, 0.72 * on * fl);
      });
      var fh = size * 1.7 * on * fl;
      var fgr = g.createLinearGradient(0, yy - size * 0.4, 0, yy - size * 0.4 - fh);
      fgr.addColorStop(0, 'rgba(255,214,120,0.95)'); fgr.addColorStop(0.6, 'rgba(255,140,40,0.95)'); fgr.addColorStop(1, 'rgba(255,70,20,0)');
      g.fillStyle = fgr; g.beginPath();
      g.moveTo(x - size * 0.34, yy - size * 0.4); g.quadraticCurveTo(x - size * 0.3, yy - size * 0.4 - fh * 0.55, x + Math.sin(S.time * 5 + i) * size * 0.15, yy - size * 0.4 - fh);
      g.quadraticCurveTo(x + size * 0.3, yy - size * 0.4 - fh * 0.55, x + size * 0.34, yy - size * 0.4); g.closePath(); g.fill();
      n++;
    }
  }

  /* ---------- celebration: fireworks above the diyas (clock-driven) --------- */
  var FW = [[255, 206, 92], [255, 130, 50], [255, 90, 140], [255, 244, 210], [140, 230, 160]];
  function drawFireworks(g, L, S) {
    if (!S.celebrate) return;
    var t = S.cT, W = L.W, H = L.H;
    add(g, function () {
      for (var b = 0; b < 16; b++) {
        var period = 7.2, bt = (t - 0.15 - b * 0.42);
        if (bt < 0) continue;
        bt = bt % period;
        var cyc = Math.floor((t - 0.15 - b * 0.42) / period);
        var x = (0.08 + hash(b * 3.1 + cyc * 7.3) * 0.84) * W, y = H * (0.16 + hash(b * 7.7 + cyc * 2.9) * 0.34);
        var col = FW[(b + cyc) % FW.length];
        var rise = clamp(bt / 0.55, 0, 1);
        if (bt < 0.55) {
          /* rocket going up */
          var ry = lerp(L.gTop, y, 1 - Math.pow(1 - rise, 2));
          g.fillStyle = 'rgba(255,230,170,0.9)'; g.fillRect(x - 0.7, ry, 1.4, 5);
          glow(g, x, ry, 5, C.fireA, 0.6);
          continue;
        }
        var a = bt - 0.55;
        if (a > 1.7) continue;
        var n = 44, rad = H * (0.55 + hash(b + cyc) * 0.25);
        glow(g, x, y, rad * 1.3, col, 0.2 * (1 - a / 1.7) * (a < 0.15 ? a / 0.15 : 1));
        for (var i = 0; i < n; i++) {
          var an = (i / n) * TAU + hash(b * 9 + i) * 0.3;
          var sp = rad * (0.55 + hash(b * 5 + i * 2.1) * 0.55);
          var e = 1 - Math.exp(-a * 3.2);
          var px = x + Math.cos(an) * sp * e, py = y + Math.sin(an) * sp * e + a * a * H * 0.18;
          var al = clamp(1 - a / 1.7, 0, 1);
          g.fillStyle = rgba(col, al * 0.95);
          g.fillRect(px - 1, py - 1, 2.2, 2.2); glow(g, px, py, 5, col, al * 0.35);
          var e2 = 1 - Math.exp(-(a - 0.06) * 3.2);
          var qx = x + Math.cos(an) * sp * e2, qy = y + Math.sin(an) * sp * e2 + (a - 0.06) * (a - 0.06) * H * 0.18;
          g.strokeStyle = rgba(col, al * 0.3); g.lineWidth = 1.1; g.beginPath(); g.moveTo(qx, qy); g.lineTo(px, py); g.stroke();
        }
      }
    });
  }

  /* ---------- finishing: vignette + film grain ------------------------------- */
  function post(g, L, T, S) {
    var W = L.W, H = L.H;
    var vg = g.createRadialGradient(W / 2, H * 0.62, H * 0.5, W / 2, H * 0.62, W * 0.62);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,' + (0.42 * T.e + 0.18 * T.d) + ')');
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
    /* edge fade at the very top so the strip melts into the page */
    var tg = g.createLinearGradient(0, 0, 0, H * 0.18);
    tg.addColorStop(0, 'rgba(0,0,0,0)'); tg.addColorStop(1, 'rgba(0,0,0,0)');
    var gc = S.cache.grain;
    if (!gc) {
      gc = S.cache.grain = document.createElement('canvas'); gc.width = gc.height = 96;
      var gx = gc.getContext('2d'), im = gx.createImageData(96, 96);
      for (var i = 0; i < im.data.length; i += 4) { var v = 128 + (hash(i * 0.37) - 0.5) * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
      gx.putImageData(im, 0, 0);
      S.cache.grainPat = g.createPattern(gc, 'repeat');
    }
    if (S.cache.grainPat) {
      g.save(); g.globalAlpha = 0.07; g.globalCompositeOperation = 'overlay';
      g.translate((Math.floor(S.time * 24) % 7) * 11, (Math.floor(S.time * 24) % 5) * 13);
      g.fillStyle = S.cache.grainPat; g.fillRect(-120, -120, W + 240, H + 240);
      g.restore();
    }
  }

  /* ======================================================================
     LIVE LAYER — everything that keeps moving while the reader is still:
     breathing, cloth in the wind, fire bowls, bats and birds, kicked-up
     dust, soft shadows, bloom. All of it is driven by the clock or by
     scroll *distance*, never by the story state, so scrubbing stays exact.
     ====================================================================== */
  function contactShadow(g, x, y, w, h, a) {
    if (a <= 0.01) return;
    g.save(); g.translate(x, y); g.scale(1, h / w);
    var gr = g.createRadialGradient(0, 0, 0, 0, 0, w);
    gr.addColorStop(0, 'rgba(0,0,0,' + a + ')'); gr.addColorStop(0.6, 'rgba(0,0,0,' + a * 0.45 + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, w, 0, TAU); g.fill();
    g.restore();
  }

  /* braziers line the road; returns their world x positions for lighting maths */
  function brazierXs(L) {
    var xs = [], gap = L.H * 2.1, x = L.margin + L.H * 0.3;
    while (x < L.ravX - L.H * 0.9) { xs.push(x + (hash(xs.length * 3.1) - 0.5) * L.H * 0.3); x += gap; }
    return xs;
  }
  function drawBraziers(g, L, T, S, xs) {
    var d = T.d, time = S.time, k = L.k;
    var by = L.gTop + L.gh * 0.42, hgt = L.H * 0.16;
    var x0 = T.camX - 60, x1 = T.camX + L.W / T.zoom + 60;
    for (var i = 0; i < xs.length; i++) {
      var x = xs[i];
      if (x < x0 || x > x1) continue;
      var fl = 0.72 + 0.28 * noise(time * 7 + i * 9) + 0.12 * Math.sin(time * 19 + i);
      var on = 1 - d * 0.85;
      /* light pool on the sand */
      add(g, function () {
        g.save(); g.translate(x, by + 2); g.scale(1, 0.22);
        var gr = g.createRadialGradient(0, 0, 0, 0, 0, hgt * 3.6);
        gr.addColorStop(0, rgba(C.fireB, 0.34 * fl * on)); gr.addColorStop(1, rgba(C.fireB, 0));
        g.fillStyle = gr; g.beginPath(); g.arc(0, 0, hgt * 3.6, 0, TAU); g.fill(); g.restore();
        glow(g, x, by - hgt * 0.9, hgt * 2.5, C.fireB, 0.20 * fl * on);
      });
      /* iron bowl on a stem */
      g.fillStyle = rgba(mix([14, 8, 10], [60, 40, 40], d), 1);
      g.beginPath(); g.moveTo(x - 1.1, by); g.lineTo(x + 1.1, by); g.lineTo(x + 0.6, by - hgt * 0.55); g.lineTo(x - 0.6, by - hgt * 0.55); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(x - hgt * 0.30, by - hgt * 0.60); g.quadraticCurveTo(x, by - hgt * 0.30, x + hgt * 0.30, by - hgt * 0.60); g.closePath(); g.fill();
      g.strokeStyle = rgba(C.fireB, 0.5 * on); g.lineWidth = 0.7;
      g.beginPath(); g.moveTo(x - hgt * 0.30, by - hgt * 0.60); g.lineTo(x + hgt * 0.30, by - hgt * 0.60); g.stroke();
      /* flames: three tongues that lean with the wind */
      var lean = Math.sin(time * 1.3 + i) * 0.6 + 0.5 + T.wind * 1.2;
      for (var f = 0; f < 3; f++) {
        var fh = hgt * (0.42 + 0.26 * noise(time * 8 + f * 4 + i * 5)) * (f === 1 ? 1.25 : 0.85) * on;
        var fx = x + (f - 1) * hgt * 0.11, fy = by - hgt * 0.60;
        var tipx = fx + lean * fh * 0.22 + Math.sin(time * 11 + f * 2 + i) * fh * 0.06;
        var cols = [C.fireC, C.fireB, C.fireA];
        for (var layer = 0; layer < 3; layer++) {
          var sc = 1 - layer * 0.28;
          g.fillStyle = rgba(cols[layer], 0.92 * on);
          g.beginPath(); g.moveTo(fx - hgt * 0.085 * sc, fy);
          g.quadraticCurveTo(fx - hgt * 0.10 * sc, fy - fh * 0.5 * sc, tipx, fy - fh * sc);
          g.quadraticCurveTo(fx + hgt * 0.10 * sc, fy - fh * 0.5 * sc, fx + hgt * 0.085 * sc, fy);
          g.closePath(); g.fill();
        }
      }
      /* sparks */
      add(g, function () {
        for (var s = 0; s < 4; s++) {
          var age = ((time * (0.5 + hash(i * 3 + s) * 0.5) + hash(s * 5.3 + i)) % 1);
          var sx = x + Math.sin(time * 2 + s * 3 + i) * hgt * 0.18 * age + lean * age * hgt * 0.25;
          var sy = by - hgt * 0.7 - age * hgt * 1.3;
          g.fillStyle = rgba(C.fireA, (1 - age) * 0.9 * on); g.fillRect(sx - 0.6, sy - 0.6, 1.2, 1.2);
        }
      });
    }
  }

  /* bats at night, birds as the light returns; slow parallax flock */
  function drawBirds(g, L, T, S) {
    var time = S.time, d = T.d;
    g.save(); layerT(g, L, T, 0.3);
    var span = L.WW * 0.5 + L.W * 1.4, n = 9;
    var col = rgba(mix([12, 6, 10], [70, 36, 50], d), 0.92);
    g.strokeStyle = col; g.fillStyle = col; g.lineCap = 'round';
    for (var i = 0; i < n; i++) {
      var sp = 14 + hash(i * 2.3) * 12;
      var bx = ((hash(i * 7.7) * span + time * sp) % span) - L.W * 0.2 + T.camX * 0.3;
      var by = L.gTop * (0.14 + hash(i * 3.1) * 0.40) + Math.sin(time * 0.9 + i * 2) * 3;
      var sz = L.H * (0.028 + hash(i * 9.1) * 0.022);
      var flap = Math.sin(time * (7 + hash(i) * 3) + i * 1.7);
      var up = flap * sz * 0.9;
      g.lineWidth = Math.max(0.9, sz * 0.18);
      g.beginPath();
      g.moveTo(bx - sz, by - up * 0.2 + (d > 0.5 ? up : -up * 0.4));
      g.quadraticCurveTo(bx - sz * 0.4, by - up - sz * 0.3, bx, by);
      g.quadraticCurveTo(bx + sz * 0.4, by - up - sz * 0.3, bx + sz, by - up * 0.2 + (d > 0.5 ? up : -up * 0.4));
      g.stroke();
      g.beginPath(); g.arc(bx, by, sz * 0.14, 0, TAU); g.fill();
    }
    g.restore();
  }

  /* footfall dust: tied to Rama's walk phase (scroll distance), so it scrubs both ways */
  function drawDust(g, L, T, S) {
    if (T.walk < 0.05) return;
    var k = L.k, steps = Math.floor(T.phase / Math.PI);
    g.save();
    for (var n = steps; n > steps - 3 && n >= 0; n--) {
      var age = (T.phase - n * Math.PI) / (Math.PI * 1.6) + (steps - n) * 0.6;
      if (age < 0 || age > 1.6) continue;
      var sx = L.ramaStand - (L.ramaStand - T.ramaX) * 0 + (T.ramaX - (T.phase - n * Math.PI) * L.k * 15 / Math.PI);
      for (var q = 0; q < 5; q++) {
        var u = age / 1.6, r = (1.2 + hash(n * 5 + q) * 1.6 + u * 3) * k * 0.45;
        var x = sx - u * (6 + q * 2.4) * k * 0.6 + (hash(n + q * 2.9) - 0.5) * 3 * k * 0.4, y = L.fy - 1 - u * (3 + q) * k * 0.35;
        g.fillStyle = rgba(mix([140, 70, 56], [210, 150, 110], T.d), (1 - u) * 0.28 * T.walk);
        g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
      }
    }
    g.restore();
  }

  /* a saffron scarf that streams behind Rama */
  function drawScarf(g, L, T, S, rama) {
    if (!rama || !rama.chestW) return;
    var k = L.k, time = S.time, c = rama.chestW;
    var wind = 0.6 + T.wind * 1.4 + T.walk * 0.9;
    var N = 12, pts = [];
    for (var i = 0; i <= N; i++) {
      var u = i / N;
      pts.push([c[0] - 3 * k - u * 24 * k * (0.7 + 0.3 * wind), c[1] - 4 * k + u * 5 * k + Math.sin(time * 5.2 - u * 5 + 1) * u * 4.2 * k * wind + Math.sin(time * 2.3 - u * 3) * u * 2 * k]);
    }
    var base = mix([232, 140, 40], [255, 200, 110], T.d * 0.6);
    g.save();
    for (var pass = 0; pass < 2; pass++) {
      g.beginPath();
      for (var a = 0; a <= N; a++) { var wdt = (1 - a / N * 0.75) * 2.2 * k; if (a === 0) g.moveTo(pts[a][0], pts[a][1] - wdt); else g.lineTo(pts[a][0], pts[a][1] - wdt); }
      for (var b = N; b >= 0; b--) { var wd2 = (1 - b / N * 0.75) * 2.2 * k; g.lineTo(pts[b][0], pts[b][1] + wd2); }
      g.closePath();
      if (pass === 0) { g.fillStyle = rgba(base, 0.96); g.fill(); }
      else { g.strokeStyle = rgba([255, 226, 160], 0.55); g.lineWidth = 0.7; g.stroke(); }
    }
    g.restore();
  }

  /* Ravana's cape, drawn in his local unit space before the body */
  function ravanaCape(g, T, S) {
    var time = S.time, w = 0.5 + T.wind * 0.9 + T.roar * 1.2;
    var hemL = [], hemR = [];
    g.save();
    g.beginPath(); g.moveTo(-23, -94);
    for (var i = 0; i <= 8; i++) {
      var u = i / 8, y = -94 + u * 86;
      g.lineTo(-23 - u * 14 - Math.sin(time * 2.3 + u * 4) * 3 * u * w - u * 5 * T.roar, y);
    }
    for (var j = 8; j >= 0; j--) {
      var v = j / 8, y2 = -94 + v * 86;
      g.lineTo(23 + v * 14 + Math.sin(time * 2.1 + v * 4 + 2) * 3 * v * w + v * 5 * T.roar, y2);
    }
    g.closePath();
    var gr = g.createLinearGradient(0, -94, 0, -8);
    gr.addColorStop(0, rgba(mix([94, 14, 26], [150, 70, 70], T.d * 0.6), 1)); gr.addColorStop(1, rgba(mix([40, 6, 14], [96, 44, 50], T.d * 0.6), 1));
    g.fillStyle = gr; g.fill();
    g.strokeStyle = rgba(mix([226, 160, 56], [255, 224, 160], T.d), 0.8); g.lineWidth = 1.2; g.stroke();
    g.restore();
  }

  /* cheap bloom: square the frame (keeps only the bright parts), blur by down/up-scaling, add it back */
  function bloom(g, S, L, amt) {
    if (amt <= 0.01 || S.W < 40) return;
    var cv = g.canvas, bw = Math.max(8, Math.round(S.W / 5)), bh = Math.max(4, Math.round(S.H / 5));
    var b = S.cache.bloom;
    if (!b) { b = S.cache.bloom = { a: document.createElement('canvas'), b: document.createElement('canvas') }; }
    if (b.a.width !== bw) { b.a.width = bw; b.a.height = bh; b.b.width = Math.round(bw / 3); b.b.height = Math.max(2, Math.round(bh / 3)); }
    var ga = b.a.getContext('2d'), gb = b.b.getContext('2d');
    ga.globalCompositeOperation = 'source-over'; ga.imageSmoothingEnabled = true;
    ga.clearRect(0, 0, bw, bh); ga.drawImage(cv, 0, 0, cv.width, cv.height, 0, 0, bw, bh);
    ga.globalCompositeOperation = 'multiply'; ga.drawImage(b.a, 0, 0);
    gb.clearRect(0, 0, b.b.width, b.b.height); gb.drawImage(b.a, 0, 0, bw, bh, 0, 0, b.b.width, b.b.height);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    g.imageSmoothingEnabled = true; g.globalCompositeOperation = 'screen'; g.globalAlpha = amt;
    g.drawImage(b.b, 0, 0, b.b.width, b.b.height, 0, 0, cv.width, cv.height);
    g.restore();
  }

  /* ======================================================================
     MAIN DRAW
     ====================================================================== */
  function draw(g, S) {
    var L = layout(S), T = timeline(S, L), p = S.p;

    drawSky(g, L, T, S);

    /* lightning */
    var fl = flashAmount(p);
    if (fl > 0.01) {
      g.save(); layerT(g, L, T, 0.3);
      var bx = (p < 0.2 ? L.ravX - L.sep * 0.55 : L.ravX - L.sep * 0.3) * 0.3 + T.camX * 0.0;
      lightningBolt(g, bx + 40, 0, bx - 10, L.gTop * 0.8, Math.floor(p * 40), fl, 1.3);
      g.restore();
      add(g, function () { g.fillStyle = 'rgba(170,190,255,' + (fl * 0.18) + ')'; g.fillRect(0, 0, L.W, L.H); });
    }

    drawFarLayers(g, L, T, S);
    drawBirds(g, L, T, S);

    /* ---- world (zoom + camera + shake) ---- */
    g.save();
    g.transform(T.zoom, 0, 0, T.zoom, -T.camX * T.zoom + T.shakeX, L.fy * (1 - T.zoom) + T.shakeY);
    drawMoon(g, L, T, S);
    g.restore();

    drawGround(g, L, T, S);
    drawFog(g, L, T, S, false);

    g.save();
    g.transform(T.zoom, 0, 0, T.zoom, -T.camX * T.zoom + T.shakeX, L.fy * (1 - T.zoom) + T.shakeY);

    /* ---- live layer: fire bowls + soft shadows sit behind the actors ---- */
    var bz = brazierXs(L);
    drawBraziers(g, L, T, S, bz);

    /* ---- Ravana ---- */
    var rav = ravanaWorld(L, T);
    contactShadow(g, rav.x - 2 * L.k, L.fy + 1, 40 * L.k, 5 * L.k, 0.5 * T.ravAlpha * (1 - T.fall * 0.5));
    contactShadow(g, T.ramaX - 1 * L.k, L.fy + 1, 20 * L.k, 3 * L.k, 0.5);
    var heads = [];
    for (var i = 0; i < 10; i++) {
      var appear = T.heads[i];
      var st = { scale: appear, eye: clamp(appear * 1.2, 0, 1) * (1 - T.dissolve * 0.8), glow: 0.4 + 0.6 * T.e + T.ravHit * 0.5, dawn: T.d, dy: (1 - appear) * 14, rot: 0, mouth: T.ravHit * 1.2 };
      /* cut heads: fly off, then grow back */
      for (var v = 0; v < 4; v++) {
        if (CUT_HEADS[v] !== i) continue;
        var cutP = VOLLEY[v] + 0.038;
        if (p >= cutP && p < cutP + 0.022) { st.scale = 0; st.flying = (p - cutP) / 0.022; }
        else if (p >= cutP + 0.022 && p < cutP + 0.055) { st.scale = smooth((p - cutP - 0.022) / 0.033); }
      }
      heads.push(st);
    }
    var throwArm = 0;
    for (var tv = 0; tv < 4; tv++) if (p >= VOLLEY[tv] - 0.004 && p < VOLLEY[tv] + 0.014) throwArm = -100 - 3;
    if (T.ravAlpha > 0.01) {
      var back = L.k;
      var offscreen = T.dissolve > 0.001;
      var target = g;
      var oc = null;
      if (offscreen) {
        oc = S.cache.rvc;
        if (!oc) { oc = S.cache.rvc = document.createElement('canvas'); }
        var dpr = S.dpr;
        if (oc.width !== Math.round(L.W * dpr) || oc.height !== Math.round(L.H * dpr)) { oc.width = Math.round(L.W * dpr); oc.height = Math.round(L.H * dpr); }
        target = oc.getContext('2d');
        target.setTransform(1, 0, 0, 1, 0, 0); target.clearRect(0, 0, oc.width, oc.height);
        target.setTransform(dpr, 0, 0, dpr, 0, 0);
        target.save();
        target.transform(T.zoom, 0, 0, T.zoom, -T.camX * T.zoom + T.shakeX, L.fy * (1 - T.zoom) + T.shakeY);
      }
      var ctx = target;
      /* backlight */
      add(ctx, function () {
        glow(ctx, rav.x, rav.y - 112 * back, 64 * back, C.fireC, 0.32 * T.e * (0.8 + 0.2 * Math.sin(S.time * 2.1)));
        glow(ctx, rav.x, rav.y - 70 * back, 80 * back, [255, 120, 60], 0.14 * T.ravHit * T.e);
      });
      ctx.save();
      var br = Math.sin(S.time * 1.5);
      ctx.translate(rav.x, rav.y); ctx.scale(back * (1 + 0.004 * br), back * (1 + 0.010 * br * (1 - T.fall)));
      /* topple backwards about the heel */
      ctx.translate(14, 0); ctx.rotate(T.fall * 1.5); ctx.translate(-14, 0);
      ctx.translate(0, T.fall * 3);
      ctx.globalAlpha = T.ravAlpha;
      /* flying (cut) heads are drawn in Ravana's local space too */
      if (T.ravAlpha > 0.02) ravanaCape(ctx, T, S);
      ravanaBody(ctx, L, T, S, { head: heads.map(function (h) { return h.scale > 0.01 || h.flying == null ? h : null; }), eye: 1, glow: 0.4 + 0.6 * T.e, dawn: T.d, throwArm: throwArm });
      for (var hf = 0; hf < 10; hf++) {
        var hh = heads[hf];
        if (hh.flying != null) {
          var u = hh.flying, H0 = HEADS[hf];
          var ex = H0.x - u * 54 * (H0.x < 0 ? 1 : 1.0) - 6, ey = H0.y - Math.sin(u * Math.PI) * 26 + u * u * 80;
          ctx.save(); ctx.globalAlpha = T.ravAlpha * (1 - u * u);
          ravHead(ctx, ex, ey, hf, T, S, { scale: 1, eye: 1, glow: 0.9, dawn: 0, dy: 0, rot: u * 6, mouth: 1 });
          ctx.restore();
          add(ctx, function () { glow(ctx, ex, ey, 14, C.fireB, 0.5 * (1 - u)); });
        }
      }
      ctx.restore();
      if (offscreen) {
        /* burn it away: holes grow with glowing rims */
        var dis = T.dissolve, N = 80;
        for (var bi = 0; bi < N; bi++) {
          var t0 = hash(bi * 2.7) * 0.6, R = (9 + hash(bi * 9.1) * 11) * back * 1.5;
          var rr = clamp((dis - t0) / 0.42, 0, 1) * R;
          if (rr <= 0.2) continue;
          var lx = (hash(bi * 1.3) - 0.5) * 70, ly = -hash(bi * 4.9) * 150;
          var fr = T.fall * 1.5, ddx = lx - 14, ddy = ly;
          var wx = rav.x + (14 + Math.cos(fr) * ddx - Math.sin(fr) * ddy) * back, wy = rav.y + (Math.sin(fr) * ddx + Math.cos(fr) * ddy + T.fall * 3) * back;
          ctx.globalCompositeOperation = 'destination-out';
          ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(wx, wy, rr, 0, TAU); ctx.fill();
          ctx.globalCompositeOperation = 'source-atop';
          var rim = ctx.createRadialGradient(wx, wy, Math.max(0, rr - 1 * back), wx, wy, rr + 4.5 * back);
          rim.addColorStop(0, 'rgba(255,230,150,0)'); rim.addColorStop(0.35, 'rgba(255,190,70,0.95)'); rim.addColorStop(1, 'rgba(255,70,20,0)');
          ctx.fillStyle = rim; ctx.beginPath(); ctx.arc(wx, wy, rr + 5 * back, 0, TAU); ctx.fill();
        }
        ctx.globalCompositeOperation = 'source-over';
        ctx.restore();
        g.restore();                                   /* leave the world transform to blit 1:1 */
        g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
        g.drawImage(oc, 0, 0);
        g.restore();
        g.save();
        g.transform(T.zoom, 0, 0, T.zoom, -T.camX * T.zoom + T.shakeX, L.fy * (1 - T.zoom) + T.shakeY);
      }
    }

    drawRoarWave(g, L, T, S, rav);

    /* dim the world while the Brahmastra is drawn */
    if (T.dim > 0.01) {
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = 'rgba(2,3,10,' + (0.52 * T.dim) + ')'; g.fillRect(0, 0, L.W * S.dpr, L.H * S.dpr);
      g.restore();
    }

    /* ---- Rama ---- */
    var navelW = [rav.x - 4 * L.k, rav.y - 66 * L.k];
    drawDust(g, L, T, S);
    g.save();
    var rb = Math.sin(S.time * 1.8) * (1 - T.walk);
    g.translate(T.ramaX, L.fy); g.scale(1 - 0.004 * rb, 1 + 0.009 * rb); g.translate(-T.ramaX, -L.fy);
    var rama = drawRama(g, L, T, S, { x: T.ramaX, targetX: navelW[0], targetY: navelW[1], nocked: T.arrowNocked, bra: T.bra * T.braGlow });
    g.restore();
    drawScarf(g, L, T, S, rama);
    /* warm bowl-light on Rama when he passes one */
    var prox = 0;
    for (var bi2 = 0; bi2 < bz.length; bi2++) prox = Math.max(prox, 1 - clamp(Math.abs(bz[bi2] - T.ramaX) / (L.H * 1.1), 0, 1));
    add(g, function () { glow(g, T.ramaX, L.fy - 40 * L.k, 46 * L.k, C.fireB, 0.16 * prox * (1 - T.d * 0.8)); });

    drawProjectiles(g, L, T, S, rama, rav);
    drawEmbers(g, L, T, S, rav);
    drawDiyas(g, L, T, S);
    g.restore();

    drawFog(g, L, T, S, true);
    drawFireworks(g, L, S);

    /* dawn bloom over everything */
    if (T.d > 0.01) add(g, function () { glow(g, L.W * 0.5, L.gTop, L.W * 0.55, [255, 190, 110], 0.12 * T.d); });
    bloom(g, S, L, 0.38 + 0.32 * T.braGlow + 0.4 * flashAmount(S.p) + 0.5 * T.ravHit * (1 - T.d) + 0.25 * T.d);
    post(g, L, T, S);
  }

  FUSE.Story.register({
    id: 'death-of-evil',
    label: 'Death of Evil',
    beats: BEATS,
    draw: draw
  });

  /* ---------- gallery thumbnail ------------------------------------------- */
  FUSE.art = FUSE.art || {};
  FUSE.art.sdeath =
    '<svg viewBox="0 0 240 104" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
    '<defs><radialGradient id="sd-moon" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#ff8a54"/><stop offset=".7" stop-color="#c43422"/><stop offset="1" stop-color="#781818"/></radialGradient>' +
    '<linearGradient id="sd-arrow" x1="0" x2="1"><stop offset="0" stop-color="#ffb347" stop-opacity="0"/><stop offset="1" stop-color="#fff1c8"/></linearGradient></defs>' +
    '<circle cx="190" cy="40" r="30" fill="url(#sd-moon)"/>' +
    '<g fill="#2b1418"><path d="M150 100v-26l8-4v-10h8v10l8 4v26z"/><path d="M200 100v-30l6-4v-8h8v8l6 4v30z"/></g>' +
    '<g fill="#e0a43c"><circle cx="162" cy="58" r="5"/><circle cx="210" cy="56" r="5"/></g>' +
    '<g transform="translate(186 100)"><path d="M-12 0v-26l-7-12 9 4 3-9 7 9 7-9 3 9 9-4-7 12v26z" fill="#4a1c22"/>' +
    '<g fill="#3a1a1c"><circle cx="-6" cy="-52" r="4.4"/><circle cx="6" cy="-52" r="4.4"/><circle cx="-12" cy="-52" r="4.4"/><circle cx="12" cy="-52" r="4.4"/><circle cx="-6" cy="-60" r="4.4"/><circle cx="6" cy="-60" r="4.4"/><circle cx="0" cy="-67" r="4.4"/></g>' +
    '<g fill="#ff4a2a"><circle cx="-7.5" cy="-52" r="1"/><circle cx="-4.5" cy="-52" r="1"/><circle cx="4.5" cy="-52" r="1"/><circle cx="7.5" cy="-52" r="1"/><circle cx="-1.5" cy="-67" r="1"/><circle cx="1.5" cy="-67" r="1"/></g>' +
    '<g fill="#e8b650"><path d="M-8 -70l2-5 3 3 3-6 3 6 3-3 2 5z"/></g>' +
    '<g stroke="#3a1a1c" stroke-width="3" stroke-linecap="round" fill="none"><path d="M-14 -32l-14-14M-14 -28l-17-4M14 -32l14-14M14 -28l17-4M-12 -36l-8-18M12 -36l8-18"/></g></g>' +
    '<g transform="translate(46 100)"><path d="M-6 0l3-24h6l3 24z" fill="#e8b02c"/><path d="M-5 -20l-5 20M5 -20l5 20" stroke="#2f5a9c" stroke-width="4" stroke-linecap="round"/>' +
    '<path d="M-6 -24h12l-1 -22h-10z" fill="#2f5a9c"/><circle cx="0" cy="-54" r="6.5" fill="#3f6fb0"/><path d="M-6 -57l2-7 2 4 2-8 2 8 2-4 2 7z" fill="#f2c64a"/>' +
    '<path d="M4 -44l22 -3" stroke="#3f6fb0" stroke-width="3.5" stroke-linecap="round"/><path d="M28 -62q10 15 0 30" stroke="#a66a2a" stroke-width="2.2" fill="none"/><path d="M28 -62l-8 15 8 15" stroke="#f3ead6" stroke-width=".8" fill="none"/></g>' +
    '<path d="M76 54H168" stroke="url(#sd-arrow)" stroke-width="2.4" stroke-linecap="round"/><circle cx="168" cy="54" r="5" fill="#ffd27a" opacity=".6"/>' +
    '<rect x="0" y="98" width="240" height="6" fill="#1a0c10"/>' +
    '<g><circle cx="20" cy="99" r="2.6" fill="#ffb347"/><circle cx="96" cy="99" r="2.6" fill="#ffb347"/><circle cx="132" cy="99" r="2.6" fill="#ffb347"/><circle cx="222" cy="99" r="2.6" fill="#ffb347"/></g>' +
    '</svg>';

  /* ---------- prop + scene entry ------------------------------------------ */
  FUSE.propDefs['story-death-of-evil'] = {
    label: 'Death of Evil', base: 'sdeath', scale: 1, widthRatio: 2.3, anchor: { x: 0.5, y: 0.5 },
    action: 'charge', launch: false, story: 'death-of-evil',
    copy: { run: 'The darkness gathers', action: 'Rama draws the Brahmastra', warn: 'One arrow', launch: 'Light wins' }
  };
  FUSE.scenes.push({
    id: 'death-of-evil', name: 'Death of Evil', group: 'stories',
    blurb: 'The story behind Diwali. Ravana rises, Rama answers with one arrow, and the lamps are lit.',
    backdrop: 'night', prop: 'story-death-of-evil', propX: 0.7, hero: { kind: 'kid' }, action: 'charge',
    finale: { type: 'story', palette: 'amber', word: 'Light wins', note: 'The first lamps of Diwali are lit' },
    timing: { lightStart: 0.35, fuseBurn: 0.75, finaleAt: 0.965 }
  });

  /* ---------- finale: a caption over the celebration the template draws ------- */
  function playStory(ctx) {
    var stage = ctx.stage, f = (ctx.config && ctx.config.finale) || {};
    var layer = document.createElement('div');
    layer.className = 'fx-layer fx-layer--story';
    stage.sceneEl.appendChild(layer);
    var bn = null, timers = [];
    if (f.word || f.note) {
      bn = document.createElement('div');
      bn.className = 'fx-banner';
      bn.innerHTML = (f.word ? '<strong>' + FUSE.util.esc(f.word) + '</strong>' : '') + (f.note ? '<span>' + FUSE.util.esc(f.note) + '</span>' : '');
      layer.appendChild(bn);
      timers.push(setTimeout(function () { bn.classList.add('is-on'); }, 450));
    }
    timers.push(setTimeout(function () { ctx.done(); }, 1800));
    return { stop: function () { timers.forEach(clearTimeout); if (layer.parentNode) layer.parentNode.removeChild(layer); } };
  }
  if (FUSE.Extras && FUSE.Extras.register) FUSE.Extras.register('story', playStory);
  else (FUSE._extraQueue = FUSE._extraQueue || []).push(['story', playStory]);
})(window);
