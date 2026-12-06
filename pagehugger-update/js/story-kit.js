// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-77609e27
/* =========================================================================
   story-kit.js — turn a story spec (JSON) into a scroll-driven strip.

   FUSE.StoryKit.compile(spec)   -> a story-strip template  {id, label, beats, draw}
   FUSE.StoryKit.register(spec)  -> validates, compiles, registers it (and, inside the
                                    Fuse builder, adds a gallery scene for it)

   The renderer is a pure function of scroll progress `p` (so it scrubs both ways);
   the clock only drives ambient life (fire, wind, birds, breathing, weather).
   Needs: js/story-kit-schema.js, js/story-strip.js, js/story-kit-actors.js.
   ========================================================================= */
(function (global) {
  'use strict';
  var FUSE = global.FUSE = global.FUSE || {}, K = FUSE.StoryKit = FUSE.StoryKit || {};
  var X = FUSE.Story.util, clamp = X.clamp, lerp = X.lerp, smooth = X.smooth, hash = X.hash, noise = X.noise, mix = X.mix, rgba = X.rgba;
  var TAU = Math.PI * 2;

  /* ---------- sky presets ---------------------------------------------------------- */
  var SKY = {
    night:    { top: [6, 8, 22],   mid: [22, 16, 40],   low: [70, 30, 56],    cloud: [40, 26, 50],    light: [150, 190, 255], base: [6, 5, 12],   amb: 0.10, orb: [238, 232, 212] },
    blood:    { top: [5, 6, 15],   mid: [34, 10, 24],   low: [112, 24, 30],   cloud: [50, 14, 24],    light: [255, 96, 60],   base: [6, 4, 8],    amb: 0.08, orb: [222, 72, 42] },
    dusk:     { top: [40, 30, 84], mid: [160, 70, 90],  low: [255, 140, 70],  cloud: [210, 110, 100], light: [255, 170, 100], base: [26, 14, 30],  amb: 0.40, orb: [255, 170, 90] },
    dawn:     { top: [44, 50, 116], mid: [206, 104, 98], low: [255, 170, 72], cloud: [255, 190, 150], light: [255, 200, 130], base: [58, 34, 52],  amb: 0.60, orb: [255, 222, 160] },
    day:      { top: [70, 140, 220], mid: [140, 190, 240], low: [230, 240, 255], cloud: [255, 255, 255], light: [255, 244, 210], base: [40, 62, 76], amb: 1.00, orb: [255, 250, 222] },
    storm:    { top: [26, 32, 40], mid: [52, 62, 70],   low: [90, 100, 96],   cloud: [60, 70, 80],    light: [190, 210, 255], base: [14, 18, 22],  amb: 0.30, orb: [160, 170, 180] },
    twilight: { top: [20, 24, 70], mid: [70, 52, 120],  low: [200, 110, 140], cloud: [110, 80, 140],  light: [170, 150, 255], base: [16, 12, 34],  amb: 0.30, orb: [232, 226, 255] },
    gold:     { top: [90, 100, 170], mid: [240, 160, 90], low: [255, 206, 120], cloud: [255, 200, 130], light: [255, 214, 140], base: [60, 34, 40],  amb: 0.70, orb: [255, 236, 172] }
  };
  K.SKY = SKY;
  function skyAt(keys, p) {
    var i = 0;
    while (i < keys.length - 1 && keys[i + 1].at <= p) i++;
    var a = SKY[keys[i].t], b = SKY[keys[Math.min(i + 1, keys.length - 1)].t];
    var u = keys[i + 1] && keys[i + 1].at > keys[i].at ? smooth((p - keys[i].at) / (keys[i + 1].at - keys[i].at)) : 0;
    if (p >= keys[keys.length - 1].at) u = 0;
    var o = {};
    ['top', 'mid', 'low', 'cloud', 'light', 'base', 'orb'].forEach(function (n) { o[n] = mix(a[n], b[n], u); });
    o.amb = lerp(a.amb, b.amb, u);
    return o;
  }

  var GROUND = {
    stone: { a: [40, 26, 28], b: [10, 7, 10], tint: 0.12 }, grass: { a: [46, 86, 44], b: [14, 34, 20], tint: 0.10 },
    sand: { a: [196, 150, 96], b: [110, 76, 50], tint: 0.12 }, snow: { a: [226, 234, 248], b: [150, 162, 196], tint: 0.14 },
    water: { a: [34, 62, 104], b: [10, 22, 48], tint: 0.18 }, lava: { a: [70, 26, 18], b: [22, 8, 8], tint: 0.06 }
  };

  /* ---------- tiny helpers ------------------------------------------------------------ */
  var hex = function (c) { return K.hex(c); };
  function glow(g, x, y, r, c, a) { K.h.glow(g, x, y, r, c, a); }
  function add(g, fn) { K.h.add(g, fn); }
  function hashStr(s) { var h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 9973; return h / 97; }
  function seg01(p, a, b) { return clamp((p - a) / (b - a), 0, 1); }

  /* ---------- layout (cached per size) ------------------------------------------------- */
  function layout(S) {
    var c = S.cache.L;
    if (c) return c;
    var W = S.W, H = S.H;
    var gh = clamp(H * 0.2, 20, 36), fy = H - gh * 0.55, k = fy * 0.0064, margin = H * 0.7;
    var WW = Math.max(W, H * 6.5);
    c = S.cache.L = { W: W, H: H, gh: gh, gTop: H - gh, fy: fy, k: k, margin: margin, WW: WW, span: WW - 2 * margin };
    return c;
  }
  function worldX(L, f) { return L.margin + f * L.span; }

  /* ---------- frame model: everything the story needs at progress p ------------------- */
  function evalActor(spec, A, p, L) {
    var tr = A.track, i = 0, n = tr.length;
    while (i < n - 1 && tr[i + 1].at <= p) i++;
    var a = tr[i], b = tr[Math.min(i + 1, n - 1)];
    var span = b.at - a.at, u = span > 0.0001 && p < b.at ? smooth(clamp((p - a.at) / span, 0, 1)) : 0;
    if (p >= tr[n - 1].at) { a = b = tr[n - 1]; u = 0; span = 1; }
    var Pa = K.pose(a.do), Pb = K.pose(b.do), P = {};
    for (var key in Pa) P[key] = lerp(Pa[key], Pb[key], u);
    var dist = 0;
    for (var j = 0; j < i; j++) dist += Math.abs(tr[j + 1].x - tr[j].x) * L.span;
    var dx = (b.x - a.x) * L.span;
    dist += Math.abs(dx) * u;
    var vel = Math.abs(dx) * 6 * u * (1 - u) / Math.max(span, 0.001);
    var sc = A.look.scale;
    var mv = clamp(vel / (L.H * 2.0), 0, 1) * (P.fall > 0.3 || P.kneel > 0.6 ? 0 : 1);
    var ph = Math.PI * dist / (L.k * sc * 15);
    var st = { x: worldX(L, lerp(a.x, b.x, u)), y: lerp(a.y, b.y, u), P: P, mv: mv, ph: ph, f: 1, aimAng: 0, dir: dx === 0 ? 0 : (dx > 0 ? 1 : -1), faceKey: u < 0.5 ? a.face : b.face, held: (u < 0.5 ? a.held : b.held) || null };
    st.vis = P.vis;
    return st;
  }

  function frameModel(spec, S, L) {
    var p = S.p, T = { p: p, sky: skyAt(spec.world.sky, p), acts: [], events: spec.events };
    var i, j;
    for (i = 0; i < spec.actors.length; i++) {
      var A = spec.actors[i];
      if (A.seed == null) A.seed = hashStr(A.id);
      T.acts.push({ A: A, st: evalActor(spec, A, p, L) });
    }
    /* facing: toward the nearest other visible actor unless told otherwise */
    for (i = 0; i < T.acts.length; i++) {
      var me = T.acts[i].st, best = null, bd = 1e9;
      for (j = 0; j < T.acts.length; j++) {
        if (j === i) continue;
        var o = T.acts[j].st;
        if (o.vis < 0.3) continue;
        var dd = Math.abs(o.x - me.x);
        if (dd < bd) { bd = dd; best = o; }
      }
      if (me.faceKey === 'left') me.f = -1;
      else if (me.faceKey === 'right') me.f = 1;
      else if (best && bd > 1) me.f = best.x >= me.x ? 1 : -1;
      else me.f = me.dir || (me.x > L.WW / 2 ? -1 : 1);
      me.target = best;
    }
    /* aim angle: from the muzzle toward the chest of whoever it is facing */
    for (i = 0; i < T.acts.length; i++) {
      var ta = T.acts[i], s2 = ta.st;
      if (!s2.target) continue;
      var ca = { L: L, A: ta.A, st: s2 }, tgt = null;
      for (j = 0; j < T.acts.length; j++) if (T.acts[j].st === s2.target) tgt = T.acts[j];
      if (!tgt) continue;
      var am = K.anchor(ca), at = K.anchor({ L: L, A: tgt.A, st: tgt.st });
      s2.aimAng = Math.atan2(at.cy - am.y, Math.max(8, Math.abs(at.cx - am.x)));
    }
    /* camera */
    function focusOf(f) {
      var vis = T.acts.filter(function (a) { return a.st.vis > 0.3; });
      if (f === 'all') {
        if (!vis.length) return { x: L.WW / 2, fit: 1 };
        var lo = 1e9, hi = -1e9;
        vis.forEach(function (a) { var ex = K.extent(a.A)[0] * L.k; lo = Math.min(lo, a.st.x - ex); hi = Math.max(hi, a.st.x + ex); });
        return { x: (lo + hi) / 2, fit: clamp(S.W / ((hi - lo) + L.H * 1.7), 0.45, 1) };
      }
      if (typeof f === 'number') return { x: worldX(L, f), fit: 1 };
      for (var q = 0; q < T.acts.length; q++) if (T.acts[q].A.id === f) return { x: T.acts[q].st.x, fit: 1 };
      return { x: L.WW / 2, fit: 1 };
    }
    var ck = spec.camera, ci = 0;
    while (ci < ck.length - 1 && ck[ci + 1].at <= p) ci++;
    var c0 = ck[ci], c1 = ck[Math.min(ci + 1, ck.length - 1)];
    var cu = c1.at > c0.at && p < c1.at ? smooth((p - c0.at) / (c1.at - c0.at)) : 0;
    var f0 = focusOf(c0.focus), f1 = focusOf(c1.focus);
    T.zoom = lerp(f0.fit * c0.zoom, f1.fit * c1.zoom, cu);
    var fx = lerp(f0.x, f1.x, cu), viewW = S.W / T.zoom;
    T.camX = viewW >= L.WW ? -(viewW - L.WW) / 2 : clamp(fx - viewW / 2, 0, L.WW - viewW);

    /* shake + flash from events (and from projectile impacts) */
    var shake = 0, flash = 0, flashC = [255, 255, 255];
    spec.events.forEach(function (e) {
      if (e.type === 'shake') { if (p >= e.at && p < e.at + e.dur) shake = Math.max(shake, e.amp * (1 - (p - e.at) / e.dur)); }
      else if (e.type === 'flash') { var u2 = (p - e.at) / e.dur; if (u2 >= 0 && u2 < 1) { var v = u2 < 0.2 ? u2 / 0.2 : 1 - (u2 - 0.2) / 0.8; if (v > flash) { flash = v; flashC = hex(e.color) || flashC; } } }
      else if (e.type === 'projectile' && e.hit) {
        var u3 = (p - e.at - e.dur) / 0.05;
        if (u3 >= 0 && u3 < 1) { var big = e.style === 'beam' || e.style === 'fireball' || e.style === 'chakra'; shake = Math.max(shake, (big ? 2.6 : 1.2) * (1 - u3)); flash = Math.max(flash, (big ? 0.32 : 0.14) * (1 - u3)); }
      } else if (e.type === 'lightning') { var u4 = (p - e.at) / 0.016; if (u4 >= 0 && u4 < 1) flash = Math.max(flash, 0.5 * (1 - u4)); }
    });
    spec.world.lightning.forEach(function (lp) { var u5 = (p - lp) / 0.016; if (u5 >= 0 && u5 < 1) flash = Math.max(flash, 0.5 * (1 - u5)); });
    T.flash = flash; T.flashC = flashC;
    T.shakeX = Math.sin(p * 2600) * shake * L.k + Math.sin(S.time * 0.55) * 0.35 * L.k;
    T.shakeY = Math.cos(p * 3100) * shake * L.k * 0.7 + Math.sin(S.time * 0.8 + 1) * 0.25 * L.k;
    /* a gentle wind that picks up with motion and drama */
    T.wind = 0.35 + 0.35 * Math.sin(S.time * 0.4) + flash * 0.3;
    return T;
  }

  /* ======================================================================
     SKY + WORLD
     ====================================================================== */
  function layerT(g, L, T, pf) { var z = T.zoom; g.transform(z, 0, 0, z, -T.camX * pf * z, L.fy * (1 - z)); }
  function worldT(g, L, T) { var z = T.zoom; g.transform(z, 0, 0, z, -T.camX * z + T.shakeX, L.fy * (1 - z) + T.shakeY); }

  function drawSky(g, L, T, S, spec) {
    var sky = T.sky, W = L.W, H = L.H;
    var bgm = T.bg, ska = bgm === 'clear' ? 0 : bgm === 'glass' ? 0.34 : 1;
    function tint(c) { return bgm === 'dark' ? mix(c, [10, 9, 18], 0.74) : bgm === 'light' ? mix(c, [242, 238, 248], 0.64) : c; }
    if (ska > 0) {
      var gr = g.createLinearGradient(0, 0, 0, L.gTop + 6);
      gr.addColorStop(0, rgba(tint(sky.top), ska)); gr.addColorStop(0.55, rgba(tint(sky.mid), ska)); gr.addColorStop(1, rgba(tint(sky.low), ska));
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
    }
    /* stars */
    if (ska > 0 && spec.world.stars && sky.amb < 0.55) {
      var vis = (0.55 - sky.amb) / 0.45;
      for (var i = 0; i < 70; i++) {
        var sx = hash(i * 3.1) * W, sy = hash(i * 7.7) * L.gTop * 0.82;
        var tw = 0.55 + 0.45 * Math.sin(S.time * (1 + hash(i) * 2.2) + i * 2.3);
        g.fillStyle = 'rgba(255,248,230,' + (vis * (0.15 + hash(i * 1.9) * 0.55) * tw) + ')';
        var sz = 0.7 + hash(i * 5.3) * 1.0; g.fillRect(sx, sy, sz, sz);
      }
    }
    /* soft clouds, slow parallax */
    g.save(); layerT(g, L, T, 0.25);
    var x0 = T.camX * 0.25 - 60, x1 = T.camX * 0.25 + W / T.zoom + 60, span = L.WW * 0.9 + 600;
    for (var c = 0; c < (ska > 0 ? 14 : 0); c++) {
      var cx = ((hash(c * 4.3) * span + S.time * (3 + hash(c) * 5)) % span) - 200, cy = L.gTop * (0.1 + hash(c * 1.7) * 0.45), r = H * (0.35 + hash(c * 2.9) * 0.5);
      if (cx + r * 2.6 < x0 || cx - r * 2.6 > x1) continue;
      g.save(); g.translate(cx, cy); g.scale(2.6, 0.5);
      var cg = g.createRadialGradient(0, 0, 0, 0, 0, r);
      cg.addColorStop(0, rgba(sky.cloud, 0.34 + 0.22 * sky.amb)); cg.addColorStop(1, rgba(sky.cloud, 0));
      g.fillStyle = cg; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.restore();
    }
    g.restore();
  }

  function drawOrb(g, L, T, S, spec) {
    if (!spec.world.moon) return;
    var sky = T.sky, cx = worldX(L, spec.world.midAt) - T.camX * 0.4 + 0, my = L.fy - 108 * L.k, r = 40 * L.k;
    g.save(); layerT(g, L, T, 0.6);
    var mx = worldX(L, spec.world.midAt) - 4 * L.k * 0;
    var sunny = sky.amb > 0.5;
    var oa = T.bg === 'clear' ? 0.45 : 1;
    add(g, function () { glow(g, cx + (T.camX * 0.4), my, r * (sunny ? 6 : 4.2), sky.orb, (sunny ? 0.34 : 0.28) * oa); });
    var o = sky.orb, gr = g.createRadialGradient(cx + T.camX * 0.4 - r * 0.25, my - r * 0.2, r * 0.1, cx + T.camX * 0.4, my, r);
    gr.addColorStop(0, rgba(mix(o, [255, 255, 255], 0.35), 1)); gr.addColorStop(0.75, rgba(o, 1)); gr.addColorStop(1, rgba(X.mix(o, [60, 20, 20], 0.25), 1));
    g.globalAlpha = oa; g.fillStyle = gr; g.beginPath(); g.arc(cx + T.camX * 0.4, my, r, 0, TAU); g.fill();
    if (!sunny) { g.fillStyle = 'rgba(40,30,40,0.14)'; g.beginPath(); g.arc(cx + T.camX * 0.4 - r * 0.3, my - r * 0.1, r * 0.2, 0, TAU); g.arc(cx + T.camX * 0.4 + r * 0.25, my + r * 0.3, r * 0.14, 0, TAU); g.fill(); }
    g.restore();
  }

  function silCol(sky, haze) { return mix(sky.base, mix(sky.mid, sky.low, 0.4), haze); }

  function drawFar(g, L, T, S, spec) {
    var kind = spec.world.far, sky = T.sky;
    if (kind === 'none') return;
    g.save(); layerT(g, L, T, 0.35);
    var lo = T.camX * 0.35 - 60, hi = T.camX * 0.35 + L.W / T.zoom + 60, step = 14, base = L.gTop + 2;
    var col = silCol(sky, 0.5);
    if (kind === 'sea') {
      var sg = g.createLinearGradient(0, L.gTop - L.H * 0.16, 0, base);
      sg.addColorStop(0, rgba(mix(sky.low, sky.mid, 0.3), 1)); sg.addColorStop(1, rgba(mix(sky.base, sky.mid, 0.35), 1));
      g.fillStyle = sg; g.fillRect(lo, L.gTop - L.H * 0.16, hi - lo, L.H * 0.16 + 3);
      g.strokeStyle = rgba(sky.light, 0.18 + 0.12 * sky.amb); g.lineWidth = 0.8;
      for (var w = 0; w < 40; w++) { var wx = lo + hash(w * 3.3) * (hi - lo), wy = L.gTop - L.H * (0.02 + hash(w * 1.7) * 0.13), ww = 10 + hash(w) * 22; var ph = Math.sin(S.time * 0.8 + w) * 4; g.beginPath(); g.moveTo(wx + ph, wy); g.lineTo(wx + ww + ph, wy); g.stroke(); }
      add(g, function () { var cx = T.camX * 0.35 + (hi - lo) * 0.62; g.save(); g.translate(cx, L.gTop - L.H * 0.07); g.scale(0.12, 1); glow(g, 0, 0, L.H * 0.9, sky.orb, 0.18); g.restore(); });
      g.restore(); return;
    }
    g.fillStyle = rgba(col, T.bg === 'clear' ? 0.62 : T.bg === 'glass' ? 0.85 : 0.96); g.beginPath(); g.moveTo(lo, base);
    for (var x = Math.floor(lo / step) * step; x <= hi; x += step) {
      var h;
      if (kind === 'dunes') h = L.H * (0.1 + 0.1 * Math.sin(x / 190) + 0.06 * Math.sin(x / 71 + 2));
      else if (kind === 'hills') h = L.H * (0.12 + 0.1 * noise(x / 210) + 0.05 * noise(x / 60 + 3));
      else h = L.H * (0.2 + 0.2 * noise(x / 120) + 0.1 * noise(x / 37 + 9));
      g.lineTo(x, L.gTop - h);
    }
    g.lineTo(hi, base); g.closePath(); g.fill();
    if (kind === 'snow') {
      g.save(); g.beginPath(); g.moveTo(lo, base);
      for (var x2 = Math.floor(lo / step) * step; x2 <= hi; x2 += step) g.lineTo(x2, L.gTop - L.H * (0.2 + 0.2 * noise(x2 / 120) + 0.1 * noise(x2 / 37 + 9)));
      g.lineTo(hi, base); g.closePath(); g.clip();
      var cg = g.createLinearGradient(0, L.gTop - L.H * 0.45, 0, L.gTop - L.H * 0.24);
      var capC = mix([240, 244, 255], sky.low, 0.35); cg.addColorStop(0, rgba(capC, 0.95)); cg.addColorStop(1, rgba(capC, 0));
      g.fillStyle = cg; g.fillRect(lo, L.gTop - L.H * 0.5, hi - lo, L.H * 0.3); g.restore();
    }
    g.restore();
  }

  /* the mid layer: city / temple / fort / village / forest / ruins */
  function drawMid(g, L, T, S, spec) {
    var kind = spec.world.mid, sky = T.sky;
    if (kind === 'none') return;
    var acc = hex(spec.world.accent), amb = sky.amb, time = S.time;
    g.save(); layerT(g, L, T, 0.6);
    var cl = T.camX * 0.6 - 80, cr = T.camX * 0.6 + L.W / T.zoom + 80;
    var cx = worldX(L, spec.world.midAt) - T.camX * 0.4, unit = L.H * 0.3;
    var tcol = silCol(sky, 0.22), roofC = mix(mix(acc, [20, 10, 10], 0.55), mix(acc, [255, 240, 200], 0.4), clamp(amb * 1.1, 0, 1)), rimC = mix(acc, [255, 232, 180], 0.35 + 0.3 * amb);
    var winA = clamp(1.1 - amb * 1.2, 0, 1);
    function windows(x, w, top, h, seedv) {
      if (winA < 0.04) return;
      var rows = Math.max(1, Math.floor(h / (L.H * 0.12)));
      for (var r = 0; r < rows; r++) {
        var wk = seedv * 31 + r * 7; if (hash(wk) < 0.3) continue;
        var wa = (0.5 + 0.5 * Math.sin(time * 1.3 + wk)) * 0.4 + 0.55;
        g.fillStyle = rgba(mix([255, 150, 50], [255, 226, 150], amb), 0.9 * wa * winA);
        g.fillRect(x - w * 0.12, top + L.H * 0.06 + r * L.H * 0.12, w * 0.24, L.H * 0.04);
      }
    }
    if (kind === 'city') {
      var towers = [[-4.6, 15, 34, 1], [-3.9, 11, 26, 2], [-3.3, 17, 42, 1], [-2.6, 12, 30, 0], [-2.0, 19, 50, 1], [-1.4, 12, 36, 2], [-0.8, 16, 28, 0], [0.9, 14, 32, 2], [1.5, 20, 52, 1], [2.1, 12, 30, 0], [2.7, 17, 44, 1], [3.3, 11, 28, 2], [3.9, 15, 36, 1], [4.5, 12, 26, 0]];
      towers.forEach(function (tw, t) {
        var tx = cx + tw[0] * unit, tww = tw[1] * L.H * 0.0126, thh = tw[2] * L.H * 0.0058;
        if (tx + tww < cl || tx - tww > cr) return;
        g.fillStyle = rgba(tcol, 0.98); g.fillRect(tx - tww / 2, L.gTop - thh, tww, thh + 2);
        g.fillRect(tx - tww * 0.34, L.gTop - thh - tww * 0.5, tww * 0.68, tww * 0.52);
        var ty = L.gTop - thh - tww * 0.5;
        g.beginPath();
        if (tw[3] === 1) { g.moveTo(tx - tww * 0.42, ty); g.bezierCurveTo(tx - tww * 0.5, ty - tww * 0.7, tx + tww * 0.5, ty - tww * 0.7, tx + tww * 0.42, ty); }
        else if (tw[3] === 2) { g.moveTo(tx - tww * 0.38, ty); g.lineTo(tx, ty - tww * 1.25); g.lineTo(tx + tww * 0.38, ty); }
        else g.rect(tx - tww * 0.46, ty - tww * 0.14, tww * 0.92, tww * 0.14);
        g.fillStyle = rgba(roofC, 1); g.fill(); g.strokeStyle = rgba(rimC, 0.9); g.lineWidth = 0.9; g.stroke();
        var top = tw[3] === 1 ? ty - tww * 0.55 : tw[3] === 2 ? ty - tww * 1.25 : ty - tww * 0.14;
        g.beginPath(); g.moveTo(tx, top); g.lineTo(tx, top - tww * 0.45); g.stroke();
        g.fillStyle = rgba(rimC, 0.95); g.beginPath(); g.arc(tx, top - tww * 0.5, 0.9, 0, TAU); g.fill();
        g.strokeStyle = rgba(rimC, 0.4 + 0.25 * amb); g.beginPath(); g.moveTo(tx - tww * 0.5, L.gTop - thh); g.lineTo(tx - tww * 0.5, L.gTop + 2); g.stroke();
        windows(tx, tww, L.gTop - thh, thh, t);
      });
    } else if (kind === 'temple') {
      [[-2.6, 0.8], [-0.9, 1.15], [0.9, 1.4], [2.7, 0.9]].forEach(function (tp, t) {
        var tx = cx + tp[0] * unit * 1.2, bw = L.H * 0.44 * tp[1], bh = L.H * 0.72 * tp[1];
        if (tx + bw < cl || tx - bw > cr) return;
        var tiers = 6;
        for (var r = 0; r < tiers; r++) {
          var u0 = r / tiers, u1 = (r + 1) / tiers, w0 = bw * (1 - u0 * 0.85) * 0.5, w1 = bw * (1 - u1 * 0.85) * 0.5;
          g.fillStyle = rgba(r % 2 ? tcol : mix(tcol, roofC, 0.14), 1);
          g.beginPath(); g.moveTo(tx - w0, L.gTop - bh * u0); g.lineTo(tx + w0, L.gTop - bh * u0); g.lineTo(tx + w1, L.gTop - bh * u1); g.lineTo(tx - w1, L.gTop - bh * u1); g.closePath(); g.fill();
          g.strokeStyle = rgba(rimC, 0.5); g.lineWidth = 0.8; g.beginPath(); g.moveTo(tx - w0, L.gTop - bh * u0); g.lineTo(tx + w0, L.gTop - bh * u0); g.stroke();
        }
        g.fillStyle = rgba(tcol, 1); g.fillRect(tx - bw * 0.5, L.gTop - bh * 0.0 - bh * 0.0, bw, 2);
        var top = L.gTop - bh;
        g.fillStyle = rgba(roofC, 1); g.beginPath(); g.ellipse(tx, top - 3, bw * 0.08, bw * 0.12, 0, 0, TAU); g.fill();
        g.strokeStyle = rgba(rimC, 0.9); g.lineWidth = 0.9; g.beginPath(); g.moveTo(tx, top - 6); g.lineTo(tx, top - bw * 0.35); g.stroke();
        var fl = Math.sin(time * 4 + t) * 2; g.fillStyle = rgba(mix([220, 60, 40], acc, 0.3), 1);
        g.beginPath(); g.moveTo(tx, top - bw * 0.35); g.lineTo(tx + bw * 0.16 + fl, top - bw * 0.3); g.lineTo(tx, top - bw * 0.24); g.closePath(); g.fill();
        g.fillStyle = rgba([0, 0, 0], 0.5); g.beginPath(); g.moveTo(tx - bw * 0.06, L.gTop); g.lineTo(tx - bw * 0.06, L.gTop - bh * 0.14); g.quadraticCurveTo(tx, L.gTop - bh * 0.2, tx + bw * 0.06, L.gTop - bh * 0.14); g.lineTo(tx + bw * 0.06, L.gTop); g.fill();
        add(g, function () { glow(g, tx, L.gTop - bh * 0.07, bw * 0.12, [255, 170, 70], 0.4 * winA); });
      });
    } else if (kind === 'fort') {
      var fw = unit * 9, fx0 = cx - fw / 2, wallH = L.H * 0.34, tooth = L.H * 0.05;
      g.fillStyle = rgba(tcol, 1); g.fillRect(fx0, L.gTop - wallH, fw, wallH + 2);
      for (var m = 0; m * tooth * 1.8 < fw; m++) g.fillRect(fx0 + m * tooth * 1.8, L.gTop - wallH - tooth, tooth, tooth + 1);
      [[0.04, 1], [0.96, 1], [0.5, 1.28]].forEach(function (tp, t) {
        var tx = fx0 + fw * tp[0], th = wallH * (1.5 + (tp[1] - 1)) , tw = L.H * 0.17 * tp[1];
        g.fillStyle = rgba(tcol, 1); g.fillRect(tx - tw / 2, L.gTop - th, tw, th + 2);
        g.fillStyle = rgba(roofC, 1); g.beginPath(); g.moveTo(tx - tw * 0.62, L.gTop - th); g.lineTo(tx, L.gTop - th - tw * 1.2); g.lineTo(tx + tw * 0.62, L.gTop - th); g.closePath(); g.fill();
        g.strokeStyle = rgba(rimC, 0.8); g.lineWidth = 0.8; g.stroke();
        g.strokeStyle = rgba(rimC, 0.9); g.beginPath(); g.moveTo(tx, L.gTop - th - tw * 1.2); g.lineTo(tx, L.gTop - th - tw * 1.8); g.stroke();
        var fl = Math.sin(time * 4 + t) * 2; g.fillStyle = rgba([220, 60, 40], 1); g.beginPath(); g.moveTo(tx, L.gTop - th - tw * 1.8); g.lineTo(tx + tw * 0.6 + fl, L.gTop - th - tw * 1.65); g.lineTo(tx, L.gTop - th - tw * 1.5); g.closePath(); g.fill();
        if (winA > 0.04) { g.fillStyle = rgba([255, 170, 70], 0.9 * winA); g.fillRect(tx - 1.5, L.gTop - th + tw * 0.5, 3, tw * 0.5); }
      });
      var gw = L.H * 0.12; g.fillStyle = rgba([0, 0, 0], 0.6); g.beginPath(); g.moveTo(cx - gw, L.gTop + 2); g.lineTo(cx - gw, L.gTop - wallH * 0.5); g.quadraticCurveTo(cx, L.gTop - wallH * 0.85, cx + gw, L.gTop - wallH * 0.5); g.lineTo(cx + gw, L.gTop + 2); g.fill();
      add(g, function () { glow(g, cx, L.gTop - wallH * 0.3, gw * 2.4, [255, 150, 60], 0.42 * (0.3 + winA)); });
    } else if (kind === 'village') {
      for (var h = 0; h < 11; h++) {
        var hx = cx + (h - 5) * unit * 0.95 + (hash(h * 3.3) - 0.5) * unit * 0.4, hw = L.H * (0.2 + hash(h * 2.1) * 0.1), hh = L.H * (0.14 + hash(h * 1.1) * 0.08);
        if (hx + hw < cl || hx - hw > cr) continue;
        g.fillStyle = rgba(tcol, 1); g.fillRect(hx - hw / 2, L.gTop - hh, hw, hh + 2);
        g.fillStyle = rgba(mix(tcol, roofC, 0.12), 1); g.beginPath(); g.moveTo(hx - hw * 0.65, L.gTop - hh); g.lineTo(hx, L.gTop - hh - hw * 0.55); g.lineTo(hx + hw * 0.65, L.gTop - hh); g.closePath(); g.fill();
        if (winA > 0.04) { g.fillStyle = rgba([255, 176, 80], (0.7 + 0.25 * Math.sin(time * 5 + h)) * winA); g.fillRect(hx - hw * 0.12, L.gTop - hh * 0.65, hw * 0.24, hh * 0.35); add(g, function () { glow(g, hx, L.gTop - hh * 0.5, hw * 0.7, [255, 160, 60], 0.18 * winA); }); }
        if (h % 3 === 0) for (var sm = 0; sm < 4; sm++) { var age = ((time * 0.35 + sm * 0.25 + h) % 1); g.fillStyle = rgba(mix(sky.cloud, [120, 120, 130], 0.5), (1 - age) * 0.22); g.beginPath(); g.arc(hx + hw * 0.25 + Math.sin(age * 4 + h) * 3 + age * 8, L.gTop - hh - hw * 0.5 - age * L.H * 0.25, 2 + age * 5, 0, TAU); g.fill(); }
      }
    } else if (kind === 'forest') {
      for (var row = 0; row < 2; row++) {
        var rc = row ? silCol(sky, 0.24) : silCol(sky, 0.4);
        for (var tx2 = Math.floor(cl / 22) * 22; tx2 < cr; tx2 += 22) {
          var th2 = L.H * (0.26 + hash(tx2 * 0.13 + row * 9) * 0.3) * (row ? 1 : 0.8), tw2 = 16 + hash(tx2 * 0.7) * 10, jx = tx2 + hash(tx2 * 0.3 + row) * 10 + row * 11;
          g.fillStyle = rgba(rc, 1);
          g.beginPath(); g.moveTo(jx - tw2 / 2, L.gTop + 2); g.lineTo(jx - tw2 * 0.25, L.gTop - th2 * 0.45); g.lineTo(jx - tw2 * 0.4, L.gTop - th2 * 0.45); g.lineTo(jx, L.gTop - th2); g.lineTo(jx + tw2 * 0.4, L.gTop - th2 * 0.45); g.lineTo(jx + tw2 * 0.25, L.gTop - th2 * 0.45); g.lineTo(jx + tw2 / 2, L.gTop + 2); g.closePath(); g.fill();
        }
      }
    } else if (kind === 'ruins') {
      for (var c2 = 0; c2 < 9; c2++) {
        var rx = cx + (c2 - 4) * unit * 0.8 + (hash(c2 * 3.1) - 0.5) * unit * 0.3, rh = L.H * (0.18 + hash(c2 * 1.3) * 0.36), rw = L.H * 0.075;
        if (rx + rw < cl || rx - rw > cr) continue;
        g.fillStyle = rgba(tcol, 1); g.beginPath(); g.moveTo(rx - rw / 2, L.gTop + 2); g.lineTo(rx - rw / 2, L.gTop - rh); g.lineTo(rx - rw * 0.2, L.gTop - rh - rw * 0.4 * hash(c2)); g.lineTo(rx + rw * 0.5, L.gTop - rh + rw * 0.2); g.lineTo(rx + rw / 2, L.gTop + 2); g.closePath(); g.fill();
        g.strokeStyle = rgba(rimC, 0.28); g.lineWidth = 0.8; g.beginPath(); g.moveTo(rx - rw / 2, L.gTop - rh); g.lineTo(rx - rw / 2, L.gTop + 2); g.stroke();
        if (c2 % 4 === 1) { g.fillStyle = rgba(tcol, 1); g.fillRect(rx, L.gTop - rh - rw * 0.7, unit * 0.8, rw * 0.7); }
      }
    }
    g.restore();
  }

  function palmTree(g, x, baseY, h, lean, col, rim, time, seed) {
    var topX = x + lean * h, topY = baseY - h;
    g.strokeStyle = col; g.fillStyle = col; g.lineCap = 'round'; g.lineWidth = Math.max(2.2, h * 0.07);
    g.beginPath(); g.moveTo(x, baseY); g.quadraticCurveTo(x + lean * h * 0.2, baseY - h * 0.6, topX, topY); g.stroke();
    for (var i = 0; i < 9; i++) {
      var a = -Math.PI * 0.95 + (i / 8) * Math.PI * 0.9, len = h * (0.36 + 0.08 * hash(seed + i)), sway = Math.sin(time * 1.2 + seed + i) * 0.04;
      var dx = Math.cos(a + sway), dy = Math.sin(a + sway), ex = topX + dx * len, ey = topY + dy * len * 0.55 + len * 0.42, cx = topX + dx * len * 0.55, cy = topY + dy * len * 0.9 - len * 0.12;
      g.beginPath(); g.moveTo(topX, topY); g.quadraticCurveTo(cx, cy - 2, ex, ey); g.quadraticCurveTo(cx, cy + len * 0.14, topX, topY + 1); g.closePath(); g.fill();
    }
    if (rim) { g.strokeStyle = rim; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x + 1.2, baseY); g.quadraticCurveTo(x + 1.2 + lean * h * 0.2, baseY - h * 0.6, topX + 1.2, topY); g.stroke(); }
  }
  function pineTree(g, x, baseY, h, col, rim, time, seed) {
    g.fillStyle = col;
    var sway = Math.sin(time * 0.9 + seed) * h * 0.012;
    for (var t = 0; t < 4; t++) {
      var u0 = t / 4, w = h * (0.34 - u0 * 0.22), y0 = baseY - h * (0.12 + u0 * 0.62), y1 = y0 - h * 0.34;
      g.beginPath(); g.moveTo(x - w + sway * u0, y0); g.lineTo(x + sway * (u0 + 0.4), y1); g.lineTo(x + w + sway * u0, y0); g.closePath(); g.fill();
    }
    g.fillRect(x - h * 0.02, baseY - h * 0.14, h * 0.04, h * 0.14);
    if (rim) { g.strokeStyle = rim; g.lineWidth = 0.7; g.beginPath(); g.moveTo(x + sway * 0.4, baseY - h * 0.95); g.lineTo(x + h * 0.1, baseY - h * 0.55); g.stroke(); }
  }

  /* ground, the back row of trees, and everything planted on it */
  function drawGroundAndProps(g, L, T, S, spec) {
    var sky = T.sky, kind = spec.world.ground, gd = GROUND[kind], dark = 0.22 + 0.78 * sky.amb;
    var ga = mix(mix(gd.a, [0, 0, 0], 1 - dark), sky.low, gd.tint), gb = mix(mix(gd.b, [0, 0, 0], 1 - dark), sky.low, gd.tint * 0.5);
    var top = L.gTop, x0 = T.camX - 80, x1 = T.camX + L.W / T.zoom + 80;
    var props = spec.world.props, time = S.time;
    var pcol = rgba(mix(sky.base, sky.mid, 0.12), 1), prim = rgba(mix(sky.light, [255, 255, 255], 0.1), 0.45);
    /* palms / pines on a back parallax */
    if (props.indexOf('palms') >= 0 || props.indexOf('pines') >= 0) {
      g.save(); layerT(g, L, T, 0.8);
      var pl = T.camX * 0.8 - 40, pr = T.camX * 0.8 + L.W / T.zoom + 40, midX = worldX(L, spec.world.midAt);
      for (var i = -6; i < 22; i++) {
        var px = i * L.H * 1.7 + hash(i * 3.3) * L.H * 0.8;
        if (px < pl || px > pr || px > midX * 0.8 - L.H * 1.2) continue;
        if (props.indexOf('palms') >= 0) palmTree(g, px, top + 3, L.H * (0.42 + hash(i * 1.9) * 0.28), (hash(i * 5.1) - 0.5) * 0.28, pcol, prim, time, i * 11);
        else pineTree(g, px, top + 3, L.H * (0.5 + hash(i * 1.9) * 0.3), pcol, prim, time, i * 11);
      }
      g.restore();
    }
    g.save(); g.transform(T.zoom, 0, 0, T.zoom, -T.camX * T.zoom, L.fy * (1 - T.zoom));
    var gr = g.createLinearGradient(0, top, 0, L.H);
    gr.addColorStop(0, rgba(ga, 1)); gr.addColorStop(1, rgba(gb, 1));
    g.fillStyle = gr; g.fillRect(x0, top, x1 - x0, L.H - top + 40);
    var mx = worldX(L, spec.world.midAt);
    if (kind === 'water') {
      add(g, function () { g.save(); g.translate(mx, top + 2); g.scale(0.22, 1); glow(g, 0, 0, L.H * 1.1, sky.orb, 0.30 * (0.4 + sky.amb * 0.6)); g.restore(); });
      g.strokeStyle = rgba(sky.light, 0.22); g.lineWidth = 0.8;
      for (var w = 0; w < 50; w++) { var wx = x0 + hash(w * 2.3) * (x1 - x0), wy = top + 3 + hash(w * 4.1) * (L.H - top - 4), ww = 8 + hash(w) * 22, sh = Math.sin(time * 1.2 + w) * 3; g.beginPath(); g.moveTo(wx + sh, wy); g.lineTo(wx + ww + sh, wy); g.stroke(); }
    } else if (kind === 'lava') {
      for (var c = 0; c < 14; c++) { var lx = x0 + hash(c * 5.1) * (x1 - x0), ly = top + 3 + hash(c * 1.3) * (L.H - top - 4); add(g, function () { g.save(); g.translate(lx, ly); g.scale(1, 0.2); glow(g, 0, 0, 30 + hash(c) * 30, [255, 100, 30], 0.32 * (0.7 + 0.3 * Math.sin(time * 2 + c))); g.restore(); }); }
      g.strokeStyle = rgba([255, 130, 40], 0.5); g.lineWidth = 0.9;
      for (var q = 0; q < 24; q++) { var qx = x0 + hash(q * 3.7) * (x1 - x0), qy = top + 3 + hash(q * 8.3) * (L.H - top - 5); g.beginPath(); g.moveTo(qx, qy); g.lineTo(qx + 12 + hash(q) * 14, qy + (hash(q * 2) - 0.5) * 3); g.stroke(); }
    } else if (kind === 'grass') {
      g.strokeStyle = rgba(mix(ga, [20, 60, 20], 0.3), 0.9); g.lineWidth = 0.9;
      for (var b = 0; b < 140; b++) { var bx = x0 + hash(b * 1.7) * (x1 - x0), by = top + 3 + hash(b * 4.9) * (L.H - top - 4); var sw = Math.sin(time * 1.6 + bx * 0.05) * 1.5; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + sw, by - 3.5 - hash(b) * 3); g.stroke(); }
    } else if (kind === 'sand') {
      g.strokeStyle = rgba(mix(ga, [255, 230, 180], 0.3), 0.35); g.lineWidth = 0.8;
      for (var r = 0; r < 40; r++) { var rx = x0 + hash(r * 3.3) * (x1 - x0), ry = top + 3 + hash(r * 7.1) * (L.H - top - 4); g.beginPath(); g.moveTo(rx, ry); g.quadraticCurveTo(rx + 10, ry - 1.5, rx + 22, ry); g.stroke(); }
    } else if (kind === 'snow') {
      for (var sp = 0; sp < 50; sp++) { var sx = x0 + hash(sp * 2.9) * (x1 - x0), sy = top + 3 + hash(sp * 6.7) * (L.H - top - 4); g.fillStyle = 'rgba(255,255,255,' + (0.25 + 0.45 * Math.abs(Math.sin(time * 1.5 + sp))) + ')'; g.fillRect(sx, sy, 1.2, 1.2); }
    } else {
      g.fillStyle = rgba(mix([6, 4, 7], [60, 40, 40], sky.amb), 0.9);
      for (var s = 0; s < 90; s++) { var px2 = Math.floor(x0 / 10) * 10 + s * (x1 - x0) / 90 + hash(s * 2.1) * 8, py = top + 3 + hash(s * 6.3) * (L.H - top - 5); g.beginPath(); g.ellipse(px2, py, 1 + hash(s) * 2.2, 0.6 + hash(s * 3.3) * 0.9, 0, 0, TAU); g.fill(); }
    }
    g.fillStyle = rgba(mix(sky.light, [255, 255, 255], 0.2), 0.18); g.fillRect(x0, top, x1 - x0, 1);
    /* the lit pool under the mid layer */
    add(g, function () { g.save(); g.translate(mx, top + 2); g.scale(1, 0.18); glow(g, 0, 0, L.H * 1.2, mix(sky.low, sky.light, 0.4), 0.16 + 0.1 * (1 - sky.amb)); g.restore(); });
    g.restore();
  }

  /* things planted in the world plane (drawn in world transform, behind the actors) */
  function drawWorldProps(g, L, T, S, spec) {
    var props = spec.world.props, sky = T.sky, time = S.time, k = L.k;
    var x0 = T.camX - 60, x1 = T.camX + L.W / T.zoom + 60, by = L.gTop + L.gh * 0.42;
    var midX = worldX(L, spec.world.midAt), dark = 0.3 + 0.7 * sky.amb;
    var dcol = rgba(mix(sky.base, [60, 40, 40], 0.1 + 0.2 * sky.amb), 1);
    if (props.indexOf('rocks') >= 0) {
      for (var r = 0; r < 14; r++) {
        var rx = L.margin * 0.5 + hash(r * 3.7) * (L.WW - L.margin), ry = L.gTop + L.gh * (0.3 + hash(r * 9.1) * 0.5), rs = L.H * (0.035 + hash(r * 2.3) * 0.05);
        if (rx < x0 || rx > x1) continue;
        g.fillStyle = dcol; g.beginPath(); g.moveTo(rx - rs * 1.2, ry); g.lineTo(rx - rs * 0.6, ry - rs * 0.9); g.lineTo(rx + rs * 0.3, ry - rs * 1.1); g.lineTo(rx + rs * 1.2, ry - rs * 0.2); g.lineTo(rx + rs * 1.3, ry); g.closePath(); g.fill();
        g.strokeStyle = rgba(sky.light, 0.25); g.lineWidth = 0.7; g.beginPath(); g.moveTo(rx - rs * 0.6, ry - rs * 0.9); g.lineTo(rx + rs * 0.3, ry - rs * 1.1); g.stroke();
      }
    }
    if (props.indexOf('reeds') >= 0) {
      g.strokeStyle = rgba(mix(sky.base, [90, 110, 60], sky.amb * 0.6), 0.95); g.lineWidth = 1; g.lineCap = 'round';
      for (var q = 0; q < 70; q++) {
        var qx = L.margin * 0.4 + hash(q * 1.9) * (L.WW - L.margin * 0.8), qy = L.gTop + L.gh * (0.5 + hash(q * 4.3) * 0.5);
        if (qx < x0 || qx > x1) continue;
        var qh = L.H * (0.08 + hash(q) * 0.1), sw = Math.sin(time * 1.5 + q) * qh * 0.18 + T.wind * qh * 0.1;
        g.beginPath(); g.moveTo(qx, qy); g.quadraticCurveTo(qx + sw * 0.4, qy - qh * 0.5, qx + sw, qy - qh); g.stroke();
      }
    }
    if (props.indexOf('flags') >= 0) {
      var xsF = [0.18, 0.4, 0.62].map(function (f) { return worldX(L, f); });
      xsF.forEach(function (fx, i) {
        if (fx < x0 || fx > x1) return;
        var fh = L.H * 0.38, fy0 = L.gTop + L.gh * 0.55;
        g.strokeStyle = dcol; g.lineWidth = 1.6; g.beginPath(); g.moveTo(fx, fy0); g.lineTo(fx, fy0 - fh); g.stroke();
        g.fillStyle = rgba(mix(hex(spec.world.accent), [200, 40, 40], 0.4), 0.95); g.beginPath(); g.moveTo(fx, fy0 - fh);
        for (var s = 0; s <= 6; s++) { var u = s / 6; g.lineTo(fx + u * fh * 0.42, fy0 - fh + Math.sin(time * 5 - u * 5 + i) * 2.4 * u + u * 1.5); }
        for (var s2 = 6; s2 >= 0; s2--) { var u2 = s2 / 6; g.lineTo(fx + u2 * fh * 0.42, fy0 - fh * 0.78 + Math.sin(time * 5 - u2 * 5 + i) * 2.4 * u2 - u2 * 1); }
        g.closePath(); g.fill();
      });
    }
    if (props.indexOf('braziers') >= 0) {
      var gap = L.H * 2.1, xs = [], x = L.margin + L.H * 0.3;
      while (x < L.WW - L.margin * 0.6) { xs.push(x + (hash(xs.length * 3.1) - 0.5) * L.H * 0.3); x += gap; }
      var hgt = L.H * 0.16, on = 1 - sky.amb * 0.7, C = { a: [255, 214, 120], b: [255, 120, 40], c: [200, 40, 20] };
      xs.forEach(function (bx, i) {
        if (bx < x0 || bx > x1) return;
        var fl = 0.72 + 0.28 * noise(time * 7 + i * 9) + 0.12 * Math.sin(time * 19 + i);
        add(g, function () {
          g.save(); g.translate(bx, by + 2); g.scale(1, 0.22); var gr = g.createRadialGradient(0, 0, 0, 0, 0, hgt * 3.6); gr.addColorStop(0, rgba(C.b, 0.34 * fl * on)); gr.addColorStop(1, rgba(C.b, 0)); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, hgt * 3.6, 0, TAU); g.fill(); g.restore();
          glow(g, bx, by - hgt * 0.9, hgt * 2.5, C.b, 0.2 * fl * on);
        });
        g.fillStyle = dcol; g.beginPath(); g.moveTo(bx - 1.1, by); g.lineTo(bx + 1.1, by); g.lineTo(bx + 0.6, by - hgt * 0.55); g.lineTo(bx - 0.6, by - hgt * 0.55); g.closePath(); g.fill();
        g.beginPath(); g.moveTo(bx - hgt * 0.30, by - hgt * 0.60); g.quadraticCurveTo(bx, by - hgt * 0.30, bx + hgt * 0.30, by - hgt * 0.60); g.closePath(); g.fill();
        K.h.flame(g, bx, by - hgt * 0.6, hgt * 0.9 * (0.4 + 0.6 * on), time, i * 5, on);
      });
    }
  }

  /* weather and ambient life that live on the screen */
  function drawFog(g, L, T, S, front) {
    var sky = T.sky, col = mix(sky.low, sky.mid, 0.4), span = L.WW + 500, n = front ? 5 : 7;
    g.save(); g.transform(T.zoom, 0, 0, T.zoom, -T.camX * T.zoom * (front ? 1.15 : 0.9), L.fy * (1 - T.zoom));
    for (var i = 0; i < n; i++) {
      var cx = ((hash(i * 5.3 + (front ? 40 : 0)) * span + S.time * (front ? 9 : 5) * (1 + (i % 3) * 0.3)) % span) - 150, cy = L.gTop + (front ? L.gh * 0.7 : -2) + hash(i * 2.2) * 5, r = L.H * (front ? 0.9 : 0.7) * (0.8 + hash(i) * 0.6);
      g.save(); g.translate(cx, cy); g.scale(3.2, front ? 0.34 : 0.26);
      var gr = g.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, rgba(col, front ? 0.2 : 0.24)); gr.addColorStop(1, rgba(col, 0));
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.restore();
    }
    g.restore();
  }
  function drawWeather(g, L, T, S, spec) {
    var W = L.W, H = L.H, time = S.time, sky = T.sky, ws = spec.world.weather;
    if (ws.indexOf('rain') >= 0) {
      g.strokeStyle = rgba(mix(sky.light, [255, 255, 255], 0.3), 0.32); g.lineWidth = 0.8; g.beginPath();
      for (var i = 0; i < 90; i++) { var x = (hash(i * 3.1) * (W + 60) - 30 + time * 40) % (W + 60), y = ((hash(i * 7.9) + time * (1.6 + hash(i))) % 1) * (H + 20) - 10; g.moveTo(x, y); g.lineTo(x - 3, y + 9); }
      g.stroke();
    }
    if (ws.indexOf('snow') >= 0) {
      for (var j = 0; j < 80; j++) { var sx = (hash(j * 2.3) * W + Math.sin(time * 0.8 + j) * 8 + time * 6) % W, sy = ((hash(j * 5.7) + time * (0.12 + hash(j) * 0.1)) % 1) * H; g.fillStyle = 'rgba(255,255,255,' + (0.35 + hash(j) * 0.5) + ')'; g.beginPath(); g.arc(sx, sy, 0.8 + hash(j * 9) * 1.2, 0, TAU); g.fill(); }
    }
    if (ws.indexOf('embers') >= 0) {
      add(g, function () { for (var e = 0; e < 40; e++) { var age = (time * (0.12 + hash(e) * 0.12) + hash(e * 4.1)) % 1, ex = (hash(e * 6.3) * W + Math.sin(time + e) * 10 + age * 20) % W, ey = L.gTop + L.gh * 0.3 - age * (L.H * 1.1); g.fillStyle = 'rgba(255,' + (150 + hash(e) * 80 | 0) + ',70,' + (1 - age) * 0.8 + ')'; g.fillRect(ex, ey, 1.3, 1.3); if (hash(e) > 0.7) glow(g, ex, ey, 5, [255, 150, 60], 0.3 * (1 - age)); } });
    }
    if (ws.indexOf('fireflies') >= 0) {
      add(g, function () { for (var f = 0; f < 18; f++) { var fx = (hash(f * 3.7) * W + Math.sin(time * 0.6 + f) * 26) % W, fy = L.gTop - H * (0.04 + hash(f * 5.3) * 0.34) + Math.sin(time * 0.9 + f * 2) * 6, pu = 0.3 + 0.7 * Math.max(0, Math.sin(time * 1.8 + f * 3)); glow(g, fx, fy, 7, [200, 255, 120], 0.6 * pu); } });
    }
    if (ws.indexOf('petals') >= 0) {
      for (var p = 0; p < 26; p++) { var px = (hash(p * 4.1) * W + Math.sin(time * 0.9 + p) * 18 + time * 12) % W, py = ((hash(p * 9.3) + time * (0.06 + hash(p) * 0.05)) % 1) * H; g.fillStyle = rgba(mix([255, 160, 190], hex(spec.world.accent), hash(p) * 0.5), 0.8); g.save(); g.translate(px, py); g.rotate(time * 1.5 + p); g.beginPath(); g.ellipse(0, 0, 2.6, 1.3, 0, 0, TAU); g.fill(); g.restore(); }
    }
    if (ws.indexOf('dust') >= 0) {
      g.strokeStyle = rgba(mix(sky.low, [210, 180, 140], 0.5), 0.2); g.lineWidth = 1;
      for (var d = 0; d < 26; d++) { var dx = (hash(d * 3.3) * W + time * (60 + hash(d) * 50)) % (W + 80) - 40, dy = L.gTop - H * 0.05 + hash(d * 6.1) * (H * 0.3); g.beginPath(); g.moveTo(dx, dy); g.lineTo(dx - 10 - hash(d) * 12, dy + 0.8); g.stroke(); }
    }
  }
  function drawBirds(g, L, T, S, spec) {
    var kind = spec.world.birds;
    if (kind === 'none') return;
    var time = S.time, sky = T.sky;
    g.save(); layerT(g, L, T, 0.3);
    var span = L.WW * 0.5 + L.W * 1.4, col = rgba(mix(sky.base, [60, 40, 50], 0.2), 0.92);
    g.strokeStyle = col; g.fillStyle = col; g.lineCap = 'round';
    for (var i = 0; i < 9; i++) {
      var bx = ((hash(i * 7.7) * span + time * (14 + hash(i * 2.3) * 12)) % span) - L.W * 0.2 + T.camX * 0.3, by = L.gTop * (0.14 + hash(i * 3.1) * 0.4) + Math.sin(time * 0.9 + i * 2) * 3, sz = L.H * (0.028 + hash(i * 9.1) * 0.022);
      var up = Math.sin(time * (7 + hash(i) * 3) + i * 1.7) * sz * 0.9, bat = kind === 'bats';
      g.lineWidth = Math.max(0.9, sz * 0.18); g.beginPath();
      g.moveTo(bx - sz, by - up * 0.2 + (bat ? -up * 0.4 : up * 0.3)); g.quadraticCurveTo(bx - sz * 0.4, by - up - sz * 0.3, bx, by);
      g.quadraticCurveTo(bx + sz * 0.4, by - up - sz * 0.3, bx + sz, by - up * 0.2 + (bat ? -up * 0.4 : up * 0.3)); g.stroke();
      g.beginPath(); g.arc(bx, by, sz * 0.14, 0, TAU); g.fill();
    }
    g.restore();
  }

  function lightningBolt(g, x0, y0, x1, y1, seed, a, w) {
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    var pts = [[x0, y0]], n = 9;
    for (var i = 1; i < n; i++) { var t = i / n; pts.push([lerp(x0, x1, t) + (hash(seed + i * 3.7) - 0.5) * 22 * (1 - t * 0.4), lerp(y0, y1, t)]); }
    pts.push([x1, y1]);
    [[w * 5, 0.18], [w * 2.4, 0.4], [w, 1]].forEach(function (s) { g.strokeStyle = 'rgba(190,210,255,' + a * s[1] + ')'; g.lineWidth = s[0]; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (var q = 1; q < pts.length; q++) g.lineTo(pts[q][0], pts[q][1]); g.stroke(); });
    g.restore();
  }

  /* ======================================================================
     ACTORS + EVENTS
     ====================================================================== */
  function shadowFor(g, c) {
    var A = c.A, st = c.st, L = c.L, ex = K.extent(A), k = L.k;
    if (A.kind === 'spirit' || st.vis < 0.02) return;
    var alt = A.kind === 'dragon' ? (36 + st.y * 60) * (1 - st.P.fall) : (A.kind === 'prop' && (A.look.shape === 'rocket' || A.look.shape === 'balloons' || A.look.shape === 'plane')) ? st.y * 260 : 0, a = 0.5 * st.vis * (1 - clamp(alt / 120, 0, 0.75)) * (1 - st.P.burn);
    var w = ex[0] * k * 0.75 * (1 + alt / 160), h = Math.max(2, w * 0.14);
    g.save(); g.translate(st.x - st.f * 2 * k, L.fy + 1); g.scale(1, h / w);
    var gr = g.createRadialGradient(0, 0, 0, 0, 0, w); gr.addColorStop(0, 'rgba(0,0,0,' + a + ')'); gr.addColorStop(0.6, 'rgba(0,0,0,' + a * 0.45 + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, w, 0, TAU); g.fill(); g.restore();
  }

  function drawActors(g, L, T, S, spec) {
    var sky = T.sky;
    T.acts.forEach(function (a) { shadowFor(g, { A: a.A, st: a.st, L: L }); });
    T.acts.forEach(function (a) {
      var st = a.st;
      if (st.vis < 0.02) return;
      var c = { L: L, A: a.A, st: st, S: S, sky: sky, wind: T.wind };
      (K.lastPos = K.lastPos || {})[spec.id + ':' + a.A.id] = { x: (st.x - T.camX) * T.zoom + T.shakeX, y: L.fy, k: L.k * a.A.look.scale * T.zoom };
      var burn = st.P.burn;
      if (burn < 0.002) { g.save(); if (st.vis < 0.999) g.globalAlpha = smooth(st.vis); K.drawActor(g, c); g.restore(); return; }
      /* burn it away: draw to an offscreen layer, punch glowing holes through it */
      var oc = S.cache['burn_' + a.A.id];
      if (!oc) oc = S.cache['burn_' + a.A.id] = document.createElement('canvas');
      var dpr = S.dpr, cw = Math.round(L.W * dpr), ch = Math.round(L.H * dpr);
      if (oc.width !== cw || oc.height !== ch) { oc.width = cw; oc.height = ch; }
      var t = oc.getContext('2d');
      t.setTransform(1, 0, 0, 1, 0, 0); t.clearRect(0, 0, cw, ch);
      t.setTransform(dpr, 0, 0, dpr, 0, 0); t.save(); worldT(t, L, T);
      K.drawActor(t, c);
      var ex = K.extent(a.A), sc = a.A.look.scale, k = L.k, fall = st.P.fall, th = -fall * 1.45, f = st.f;
      var Hh = ex[1] * k, Hw = ex[0] * k, N = 70;
      for (var i = 0; i < N; i++) {
        var t0 = hash(i * 2.7) * 0.55, R = (6 + hash(i * 9.1) * 10) * k * sc * 1.4;
        var rr = clamp((burn - t0) / 0.45, 0, 1) * R;
        if (rr <= 0.2) continue;
        var lx = (hash(i * 1.3) - 0.5) * Hw * 1.3, ly = -hash(i * 4.9) * Hh * 0.95;
        var rx = lx * Math.cos(th) - ly * Math.sin(th), ry = lx * Math.sin(th) + ly * Math.cos(th);
        var wx = st.x + f * rx, wy = L.fy + ry + fall * 3.5 * k;
        t.globalCompositeOperation = 'destination-out'; t.fillStyle = '#000'; t.beginPath(); t.arc(wx, wy, rr, 0, TAU); t.fill();
        t.globalCompositeOperation = 'source-atop';
        var rim = t.createRadialGradient(wx, wy, Math.max(0, rr - 1 * k), wx, wy, rr + 4.5 * k);
        rim.addColorStop(0, 'rgba(255,230,150,0)'); rim.addColorStop(0.35, 'rgba(255,190,70,0.95)'); rim.addColorStop(1, 'rgba(255,70,20,0)');
        t.fillStyle = rim; t.beginPath(); t.arc(wx, wy, rr + 5 * k, 0, TAU); t.fill();
      }
      t.globalCompositeOperation = 'source-over'; t.restore();
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1 - smooth((burn - 0.96) / 0.04); g.drawImage(oc, 0, 0); g.restore();
      /* embers lifting off the burning body */
      var env = Math.sin(clamp(burn, 0, 1) * Math.PI);
      add(g, function () {
        for (var e = 0; e < 70; e++) {
          var age = ((S.time * (0.25 + hash(e) * 0.3) + hash(e * 3.1)) % 1);
          var bx = st.x + f * (-fall * Hh * 0.45 * hash(e * 1.7) + (hash(e * 5.3) - 0.5) * Hw), by = L.fy - hash(e * 2.9) * Hh * (1 - fall * 0.85) * 0.9 - age * Hh * 0.8;
          var al = (1 - age) * env * (0.4 + 0.6 * hash(e));
          g.fillStyle = rgba(mix([255, 214, 120], [200, 40, 20], age), al); g.fillRect(bx, by, 1.6, 1.6);
          if (hash(e) > 0.75) glow(g, bx, by, 4 * k, [255, 130, 40], 0.35 * al);
        }
      });
    });
  }

  function evPos(L, T, ref, which) {
    if (ref && typeof ref === 'object') return { x: worldX(L, ref.x), y: L.fy - 62 * L.k };
    for (var i = 0; i < T.acts.length; i++) if (T.acts[i].A.id === ref) {
      var an = K.anchor({ L: L, A: T.acts[i].A, st: T.acts[i].st });
      return which === 'from' ? { x: an.x, y: an.y } : { x: an.cx, y: an.cy };
    }
    return { x: L.WW / 2, y: L.fy - 60 * L.k };
  }
  var PCOL = { box: [220, 180, 120], product: [255, 230, 160], arrow: [255, 218, 150], fireball: [255, 130, 40], bolt: [170, 205, 255], beam: [255, 240, 190], spear: [225, 225, 235], chakra: [120, 224, 255], orb: [255, 190, 255] };

  function drawEvents(g, L, T, S, spec) {
    var p = T.p, k = L.k, time = S.time;
    spec.events.forEach(function (e, ei) {
      if (e.type === 'projectile') {
        var u = (p - e.at) / e.dur;
        if (u < -0.001 || u > 1 + 0.06 / e.dur + 0.4) return;
        var a = evPos(L, T, e.from, 'from'), b = evPos(L, T, e.to, 'to'), col = hex(e.color) || PCOL[e.style], dist = Math.hypot(b.x - a.x, b.y - a.y);
        var arcH = (e.style === 'fireball' || e.style === 'spear' || e.style === 'orb') ? Math.min(dist * 0.12, 20 * k) : (e.style === 'box' || e.style === 'product') ? Math.min(dist * 0.32, 74 * k) + 14 * k : 0;
        function pos(t) { return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) - Math.sin(Math.PI * clamp(t, 0, 1)) * arcH }; }
        if (u >= 0 && u <= 1) {
          var h = pos(u), ang = Math.atan2(pos(Math.min(1, u + 0.02)).y - pos(Math.max(0, u - 0.02)).y, pos(Math.min(1, u + 0.02)).x - pos(Math.max(0, u - 0.02)).x);
          if ((e.style === 'box' || e.style === 'product') && K.thrown) { K.thrown(g, e, h, u, k, time, ang); }
          else if (e.style === 'beam') {
            var fade = 1;
            add(g, function () {
              g.strokeStyle = rgba(col, 0.3 * fade); g.lineWidth = 9 * k; g.lineCap = 'round'; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(h.x, h.y); g.stroke();
              g.strokeStyle = rgba(col, 0.7 * fade); g.lineWidth = 3.4 * k; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(h.x, h.y); g.stroke();
              g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 1.2 * k; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(h.x, h.y); g.stroke();
              glow(g, h.x, h.y, 16 * k, col, 0.8);
            });
          } else if (e.style === 'bolt') {
            lightningBolt(g, a.x, a.y, h.x, h.y, Math.floor(p * 90) + ei * 7, 1, 1.3 * k);
            add(g, function () { glow(g, h.x, h.y, 14 * k, col, 0.7); });
          } else {
            for (var j = 8; j >= 1; j--) { var tp = pos(Math.max(0, u - j * 0.035)); add(g, function () { glow(g, tp.x, tp.y, (e.style === 'fireball' ? 11 : 6) * k * (1 - j / 9), col, 0.28 * (1 - j / 9)); }); }
            if (e.style === 'arrow') {
              g.save(); g.translate(h.x, h.y); g.rotate(ang); g.strokeStyle = rgba([240, 224, 180], 1); g.lineWidth = 1.5 * k; g.lineCap = 'round'; g.beginPath(); g.moveTo(-24 * k, 0); g.lineTo(0, 0); g.stroke();
              g.fillStyle = 'rgba(235,238,245,1)'; g.beginPath(); g.moveTo(5 * k, 0); g.lineTo(-1 * k, -2.2 * k); g.lineTo(-1 * k, 2.2 * k); g.closePath(); g.fill();
              g.strokeStyle = rgba(col, 1); g.lineWidth = 1 * k; g.beginPath(); g.moveTo(-24 * k, 0); g.lineTo(-29 * k, -2.4 * k); g.moveTo(-24 * k, 0); g.lineTo(-29 * k, 2.4 * k); g.stroke(); g.restore();
              add(g, function () { glow(g, h.x, h.y, 8 * k, col, 0.5); });
            } else if (e.style === 'spear') {
              g.save(); g.translate(h.x, h.y); g.rotate(ang); g.strokeStyle = 'rgba(160,110,60,1)'; g.lineWidth = 2 * k; g.beginPath(); g.moveTo(-34 * k, 0); g.lineTo(0, 0); g.stroke();
              g.fillStyle = 'rgba(225,228,236,1)'; g.beginPath(); g.moveTo(9 * k, 0); g.lineTo(0, -3 * k); g.lineTo(0, 3 * k); g.closePath(); g.fill(); g.restore();
            } else if (e.style === 'fireball') {
              add(g, function () { glow(g, h.x, h.y, 22 * k, [255, 110, 30], 0.55); glow(g, h.x, h.y, 11 * k, [255, 220, 130], 0.9); });
              g.fillStyle = 'rgba(255,248,220,0.95)'; g.beginPath(); g.arc(h.x, h.y, 3.6 * k, 0, TAU); g.fill();
            } else if (e.style === 'chakra') {
              g.save(); g.translate(h.x, h.y); g.rotate(time * 18);
              add(g, function () { glow(g, 0, 0, 20 * k, col, 0.55); });
              g.strokeStyle = rgba(col, 1); g.lineWidth = 2 * k; g.beginPath(); g.arc(0, 0, 8 * k, 0, TAU); g.stroke();
              g.fillStyle = rgba(mix(col, [255, 255, 255], 0.4), 1);
              for (var z = 0; z < 8; z++) { g.save(); g.rotate(z * TAU / 8); g.beginPath(); g.moveTo(8 * k, -1.4 * k); g.lineTo(13 * k, 0); g.lineTo(8 * k, 1.4 * k); g.closePath(); g.fill(); g.restore(); }
              g.restore();
            } else { add(g, function () { glow(g, h.x, h.y, 14 * k, col, 0.8); glow(g, h.x, h.y, 6 * k, [255, 255, 255], 0.9); }); }
          }
        } else if (u > 1 && e.style === 'beam') {
          var fa = 1 - clamp((u - 1) / 0.25, 0, 1);
          add(g, function () { g.strokeStyle = rgba(col, 0.6 * fa); g.lineWidth = 3.4 * k * fa; g.lineCap = 'round'; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); });
        }
        /* impact */
        var iu = (p - e.at - e.dur) / 0.06;
        if (e.hit && iu >= 0 && iu < 1) {
          add(g, function () {
            glow(g, b.x, b.y, (12 + iu * 34) * k, col, 0.8 * (1 - iu));
            g.strokeStyle = rgba(col, 0.8 * (1 - iu)); g.lineWidth = (3 * (1 - iu) + 0.6) * k; g.beginPath(); g.arc(b.x, b.y, (4 + iu * 30) * k, 0, TAU); g.stroke();
            for (var s = 0; s < 14; s++) { var sa = hash(ei * 9 + s * 3.7) * TAU, sp = (14 + hash(ei + s * 5.1) * 26) * k; glow(g, b.x + Math.cos(sa) * sp * iu, b.y + Math.sin(sa) * sp * iu + iu * iu * 10 * k, 3.2 * k, mix(col, [255, 255, 255], 0.4), 0.8 * (1 - iu)); }
          });
        }
      } else if (e.type === 'shockwave') {
        var su = (p - e.at) / e.dur;
        if (su < 0 || su > 1) return;
        var o = evPos(L, T, e.from, 'to'), sc = hex(e.color) || [255, 120, 80], r = su * L.H * 3.4;
        g.save(); g.translate(o.x, L.fy - 2 * k); g.scale(1, 0.22);
        var rg = g.createRadialGradient(0, 0, Math.max(0, r - L.H * 0.9), 0, 0, r + 4);
        rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(0.8, 'rgba(10,0,6,' + 0.42 * (1 - su) + ')'); rg.addColorStop(1, rgba(sc, 0.0));
        g.fillStyle = rg; g.beginPath(); g.arc(0, 0, r + 4, 0, TAU); g.fill();
        g.strokeStyle = rgba(sc, 0.85 * (1 - su)); g.lineWidth = Math.max(0.8, 7 * k * (1 - su)); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke();
        g.restore();
      } else if (e.type === 'burst') {
        var bu = (p - e.at) / 0.06;
        if (bu < 0 || bu > 1) return;
        var bp = evPos(L, T, e.from, 'to'), bc = hex(e.color) || [255, 190, 90];
        add(g, function () {
          glow(g, bp.x, bp.y, (10 + bu * 24) * k, bc, 0.6 * (1 - bu));
          for (var q = 0; q < e.count; q++) { var qa = hash(ei * 11 + q * 3.3) * TAU, qs = (10 + hash(ei + q * 7.1) * 34) * k; glow(g, bp.x + Math.cos(qa) * qs * bu, bp.y + Math.sin(qa) * qs * bu + bu * bu * 12 * k, 2.8 * k, bc, 0.9 * (1 - bu)); }
        });
      }
    });
  }

  /* ======================================================================
     FINALE (clock-driven once the finale starts)
     ====================================================================== */
  function fallPoint(L, T, spec) {
    var best = null;
    T.acts.forEach(function (a) { if (a.st.P.fall > 0.3 || a.st.P.burn > 0.1 || a.st.P.kneel > 0.5) best = a.st.x; });
    return best == null ? worldX(L, spec.world.midAt) : best;
  }
  function drawLamps(g, L, T, S, spec) {
    var fin = spec.finale, vis = smooth(seg01(S.p, fin.at - 0.04, fin.at)) * 0.9 + (S.celebrate ? 0.1 : 0);
    if (vis <= 0.01) return;
    var center = fallPoint(L, T, spec), cT = S.cT, speed = L.H * 5, acc = hex(spec.world.accent), time = S.time;
    var gap = L.H * 0.56;
    g.save(); worldT(g, L, T);
    for (var row = 0; row < 2; row++) {
      var y = L.gTop + L.gh * (row ? 0.78 : 0.4), sz = L.H * (row ? 0.058 : 0.046);
      for (var x = L.margin * 0.3 + (row ? gap / 2 : 0); x < L.WW - L.margin * 0.2; x += gap) {
        if (x < T.camX - 30 || x > T.camX + L.W / T.zoom + 30) continue;
        var lit = S.celebrate ? smooth((cT * speed - Math.abs(x - center)) / (L.H * 0.7)) : 0;
        var fl = 0.78 + 0.22 * Math.sin(time * (6 + hash(x) * 4) + x), fh = sz * 1.5 * lit * fl;
        g.fillStyle = rgba(mix([60, 30, 22], [210, 110, 50], lit * 0.6), vis); g.beginPath(); g.moveTo(x - sz, y - sz * 0.4); g.quadraticCurveTo(x, y + sz * 0.8, x + sz, y - sz * 0.4); g.closePath(); g.fill();
        if (lit > 0.01) {
          add(g, function () { g.save(); g.translate(x, y + 1); g.scale(1, 0.25); glow(g, 0, 0, sz * 6, [255, 170, 70], 0.4 * lit * vis); g.restore(); glow(g, x, y - sz * 0.9, sz * 3.4, [255, 190, 90], 0.5 * lit * vis); });
          g.fillStyle = rgba([255, 240, 190], lit * vis); g.beginPath(); g.moveTo(x - sz * 0.34, y - sz * 0.4); g.quadraticCurveTo(x - sz * 0.3, y - sz * 0.4 - fh * 0.55, x + Math.sin(time * 5 + x) * sz * 0.15, y - sz * 0.4 - fh); g.quadraticCurveTo(x + sz * 0.3, y - sz * 0.4 - fh * 0.5, x + sz * 0.34, y - sz * 0.4); g.closePath(); g.fill();
        }
      }
    }
    g.restore();
  }
  function drawFinaleOverlay(g, L, T, S, spec) {
    if (!S.celebrate) return;
    var type = spec.finale.type, cT = S.cT, W = L.W, H = L.H, acc = hex(spec.world.accent), time = S.time;
    if (type === 'fireworks') {
      add(g, function () {
        var cur = Math.floor(cT / 0.5);
        for (var i = Math.max(0, cur - 4); i <= cur; i++) {
          var age = cT - (0.15 + i * 0.5); if (age < 0 || age > 2) continue;
          var bx = W * (0.1 + hash(i * 7.3) * 0.8), by = H * (0.12 + hash(i * 3.9) * 0.3), hue = [[255, 220, 130], [255, 150, 120], [160, 220, 255], [255, 190, 255]][i % 4];
          if (age < 0.35) { glow(g, bx, by + (0.35 - age) * H * 1.4, 3, hue, 0.9); continue; }
          var a2 = age - 0.35;
          for (var s = 0; s < 26; s++) { var an = s / 26 * TAU, sp = H * (0.28 + hash(i * 5 + s) * 0.18); glow(g, bx + Math.cos(an) * sp * a2, by + Math.sin(an) * sp * a2 + a2 * a2 * H * 0.3, 3, hue, Math.max(0, 1 - a2 / 1.65) * 0.9); }
        }
      });
    } else if (type === 'petals') {
      var f = smooth(cT / 1.2);
      for (var p = 0; p < 70; p++) { var px = (hash(p * 4.1) * W + Math.sin(cT * 0.9 + p) * 20) % W, py = ((hash(p * 9.3) * 0.4 + cT * (0.22 + hash(p) * 0.1)) % 1.2) * H - H * 0.1; g.fillStyle = rgba(mix([255, 150, 190], [255, 240, 200], hash(p * 2.1)), 0.85 * f); g.save(); g.translate(px, py); g.rotate(cT * 2 + p); g.beginPath(); g.ellipse(0, 0, 3, 1.5, 0, 0, TAU); g.fill(); g.restore(); }
    } else if (type === 'sunrise') {
      var u = smooth(cT / 2.2), sy = lerp(L.gTop + H * 0.3, L.gTop - H * 0.35, u), sx = W * 0.5;
      add(g, function () { glow(g, sx, sy, H * 2.4, [255, 200, 110], 0.42 * u); for (var r = 0; r < 12; r++) { var ra = r / 12 * Math.PI + Math.PI; g.strokeStyle = 'rgba(255,220,150,' + 0.12 * u + ')'; g.lineWidth = 6; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + Math.cos(ra) * H * 3, sy + Math.sin(ra) * H * 3); g.stroke(); } });
      g.fillStyle = 'rgba(255,236,180,' + (0.95 * u) + ')'; g.beginPath(); g.arc(sx, sy, H * 0.2, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,200,120,' + (0.14 * u) + ')'; g.fillRect(0, 0, W, H);
    } else if (type === 'confetti') {
      var cf = smooth(cT / 0.6), cpal = [acc, [255, 210, 90], [90, 190, 255], [255, 120, 170], [140, 230, 160], [255, 255, 255]];
      for (var q = 0; q < 90; q++) { var tt = (cT * (0.35 + hash(q) * 0.3) + hash(q * 6.1)) % 1, qx = W * hash(q * 3.9) + Math.sin(cT * 2 + q) * 14, qy = -8 + tt * (H + 16); g.save(); g.translate(qx, qy); g.rotate(cT * (3 + hash(q) * 4) + q); g.scale(1, Math.abs(Math.cos(cT * 4 + q * 1.7)) * 0.9 + 0.1); g.fillStyle = rgba(cpal[q % cpal.length], 0.95 * cf); g.fillRect(-3, -1.6, 6, 3.2); g.restore(); }
    } else if (type === 'stars') {
      add(g, function () {
        for (var i = 0; i < 60; i++) { var tw = 0.4 + 0.6 * Math.abs(Math.sin(cT * 1.5 + i * 2.1)), sx = hash(i * 3.3) * W, sy = hash(i * 8.1) * L.gTop; glow(g, sx, sy, 5 + hash(i) * 4, [255, 244, 210], 0.55 * tw * smooth(cT / 1.2)); }
        for (var s = 0; s < 4; s++) { var age = (cT * 0.8 - s * 0.7) % 3; if (age < 0 || age > 1) continue; var x = W * (0.1 + hash(s * 4.3) * 0.5) + age * W * 0.3, y = H * (0.05 + hash(s * 6.1) * 0.25) + age * H * 0.25; for (var t = 0; t < 8; t++) glow(g, x - t * 4, y - t * 2.4, 3, [255, 255, 230], (1 - t / 8) * (1 - age) * 0.8); }
      });
    }
  }

  /* ---------- the vignette + grain + bloom (shared look) -------------------------------- */
  function bloom(g, S, amt) {
    if (amt <= 0.01 || S.W < 40) return;
    var cv = g.canvas, bw = Math.max(8, Math.round(S.W / 5)), bh = Math.max(4, Math.round(S.H / 5));
    var b = S.cache.bloom;
    if (!b) b = S.cache.bloom = { a: document.createElement('canvas'), b: document.createElement('canvas') };
    if (b.a.width !== bw) { b.a.width = bw; b.a.height = bh; b.b.width = Math.round(bw / 3); b.b.height = Math.max(2, Math.round(bh / 3)); }
    var ga = b.a.getContext('2d'), gb = b.b.getContext('2d');
    ga.globalCompositeOperation = 'source-over'; ga.imageSmoothingEnabled = true; ga.clearRect(0, 0, bw, bh);
    ga.drawImage(cv, 0, 0, cv.width, cv.height, 0, 0, bw, bh);
    ga.globalCompositeOperation = 'multiply'; ga.drawImage(b.a, 0, 0);
    gb.clearRect(0, 0, b.b.width, b.b.height); gb.drawImage(b.a, 0, 0, bw, bh, 0, 0, b.b.width, b.b.height);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = true; g.globalCompositeOperation = 'screen'; g.globalAlpha = amt;
    g.drawImage(b.b, 0, 0, b.b.width, b.b.height, 0, 0, cv.width, cv.height); g.restore();
  }
  function post(g, L, T, S) {
    var W = L.W, H = L.H, sky = T.sky;
    if (T.bg === 'clear') return;
    var vg = g.createRadialGradient(W / 2, H * 0.62, H * 0.5, W / 2, H * 0.62, W * 0.62);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,' + (0.1 + 0.32 * (1 - sky.amb)) * (T.bg === 'light' ? 0.4 : 1) + ')');
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
    var gc = S.cache.grain;
    if (!gc) {
      gc = S.cache.grain = document.createElement('canvas'); gc.width = gc.height = 96;
      var gx = gc.getContext('2d'), im = gx.createImageData(96, 96);
      for (var i = 0; i < im.data.length; i += 4) { var v = 128 + (hash(i * 0.37) - 0.5) * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
      gx.putImageData(im, 0, 0); S.cache.grainPat = g.createPattern(gc, 'repeat');
    }
    if (S.cache.grainPat) {
      g.save(); g.globalAlpha = 0.06; g.globalCompositeOperation = 'overlay';
      g.translate((Math.floor(S.time * 24) % 7) * 11, (Math.floor(S.time * 24) % 5) * 13);
      g.fillStyle = S.cache.grainPat; g.fillRect(-120, -120, W + 240, H + 240); g.restore();
    }
  }

  /* ======================================================================
     THE FRAME
     ====================================================================== */
  function drawFrame(spec, g, S) {
    var L = layout(S), T = frameModel(spec, S, L), sky = T.sky;
    T.bg = S.bg || spec.background || 'scene';
    drawSky(g, L, T, S, spec);
    /* lightning bolts from the spec */
    var bolts = spec.world.lightning.slice();
    spec.events.forEach(function (e) { if (e.type === 'lightning') bolts.push(e.at); });
    bolts.forEach(function (lp, bi) {
      var u = (S.p - lp) / 0.016;
      if (u < 0 || u >= 1) return;
      g.save(); layerT(g, L, T, 0.3);
      var bx = T.camX * 0.3 + L.W * (0.2 + hash(bi * 3.1 + Math.floor(lp * 100)) * 0.6) / T.zoom;
      lightningBolt(g, bx + 30, 0, bx - 10, L.gTop * 0.85, Math.floor(lp * 400), 1 - u, 1.4); g.restore();
    });
    drawOrb(g, L, T, S, spec);
    drawFar(g, L, T, S, spec);
    drawBirds(g, L, T, S, spec);
    drawMid(g, L, T, S, spec);
    drawGroundAndProps(g, L, T, S, spec);
    drawFog(g, L, T, S, false);

    g.save(); worldT(g, L, T);
    drawWorldProps(g, L, T, S, spec);
    drawActors(g, L, T, S, spec);
    drawEvents(g, L, T, S, spec);
    g.restore();

    if (spec.finale.type === 'lamps') drawLamps(g, L, T, S, spec);
    drawFog(g, L, T, S, true);
    drawWeather(g, L, T, S, spec);
    drawFinaleOverlay(g, L, T, S, spec);
    if (T.flash > 0.01) add(g, function () { g.fillStyle = rgba(T.flashC, T.flash * 0.5); g.fillRect(0, 0, L.W, L.H); });
    bloom(g, S, 0.24 + 0.4 * T.flash + 0.1 * (1 - sky.amb));
    post(g, L, T, S);
  }

  /* ---------- compile + register ------------------------------------------------------------ */
  K.compile = function (spec) {
    return { id: spec.id, label: spec.name, beats: spec.beats, spec: spec, nativeBg: true, draw: function (g, S) { drawFrame(spec, g, S); } };
  };

  function thumb(spec) {
    var sky = SKY[spec.world.sky[0].t], c = function (a) { return 'rgb(' + a.map(Math.round).join(',') + ')'; };
    var end = SKY[spec.world.sky[spec.world.sky.length - 1].t];
    var acc = spec.world.accent, parts = [];
    parts.push('<defs><linearGradient id="kg' + spec.id.length + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c(sky.top) + '"/><stop offset=".7" stop-color="' + c(sky.mid) + '"/><stop offset="1" stop-color="' + c(sky.low) + '"/></linearGradient></defs>');
    parts.push('<rect width="240" height="104" fill="url(#kg' + spec.id.length + ')"/>');
    if (spec.world.moon) parts.push('<circle cx="' + (60 + spec.world.midAt * 150) + '" cy="40" r="22" fill="' + c(sky.orb) + '" opacity=".9"/>');
    var sil = c(sky.base);
    parts.push('<path d="M0 84 L30 62 L60 80 L96 56 L130 78 L170 60 L240 84 V100 H0z" fill="' + sil + '" opacity=".75"/>');
    var mx = 40 + spec.world.midAt * 170;
    if (spec.world.mid !== 'none') parts.push('<g fill="' + sil + '"><rect x="' + (mx - 30) + '" y="58" width="14" height="42"/><rect x="' + (mx - 10) + '" y="48" width="18" height="52"/><rect x="' + (mx + 12) + '" y="62" width="16" height="38"/></g><g fill="' + acc + '"><circle cx="' + (mx - 23) + '" cy="58" r="6"/><circle cx="' + (mx - 1) + '" cy="48" r="8"/><circle cx="' + (mx + 20) + '" cy="62" r="6"/></g>');
    parts.push('<rect y="96" width="240" height="8" fill="' + sil + '"/>');
    spec.actors.forEach(function (a, i) {
      var kf = a.track.filter(function (q) { return q.at >= 0.5; })[0] || a.track[a.track.length - 1], x = 20 + kf.x * 200, L = a.look, s = a.kind === 'giant' ? 1.5 : 1;
      if (a.kind === 'animal') { var sp = L.species || 'bear', fc = L.skin; parts.push('<g transform="translate(' + x + ' 96) scale(' + (sp === 'bear' ? 0.5 : 0.62) + ')">' + (sp === 'bear' ? '<rect x="-14" y="-52" width="28" height="34" rx="10" fill="' + (L.top) + '"/><circle cx="0" cy="-70" r="17" fill="' + fc + '"/><circle cx="-13" cy="-83" r="7" fill="' + fc + '"/><circle cx="13" cy="-83" r="7" fill="' + fc + '"/><ellipse cx="0" cy="-65" rx="8" ry="6" fill="' + L.cloth + '"/>' : '<ellipse cx="0" cy="-26" rx="26" ry="14" fill="' + fc + '"/><circle cx="26" cy="-38" r="11" fill="' + fc + '"/><rect x="-18" y="-16" width="6" height="16" fill="' + fc + '"/><rect x="14" y="-16" width="6" height="16" fill="' + fc + '"/>') + '</g>'); }
      else if (a.kind === 'prop') { var sh = L.shape || 'box'; parts.push('<g transform="translate(' + x + ' 99) scale(0.6)">' + (sh === 'tree' || sh === 'pine' ? '<rect x="-4" y="-40" width="8" height="40" fill="#6b4a2c"/><circle cx="0" cy="-56" r="22" fill="' + L.skin + '"/>' : sh === 'shop' ? '<rect x="-36" y="-50" width="72" height="50" fill="' + L.skin + '"/><rect x="-38" y="-56" width="76" height="14" fill="' + L.top + '"/>' : sh === 'rocket' ? '<path d="M0 -80 Q12 -50 10 -8 H-10 Q-12 -50 0 -80z" fill="#f2f4fa"/><path d="M0 -80 Q7 -70 8 -62 H-8 Q-7 -70 0 -80z" fill="' + L.top + '"/>' : '<rect x="-16" y="-28" width="32" height="28" fill="' + L.skin + '"/><rect x="-3" y="-28" width="6" height="28" fill="' + L.accent + '"/>') + '</g>'); }
      else if (a.kind === 'dragon') parts.push('<g transform="translate(' + x + ' 52)"><path d="M-30 6 Q-10 -6 14 0 L22 -4 L20 4 Q0 12 -30 6z" fill="' + L.skin + '"/><path d="M-6 -2 L-18 -26 L10 -4z" fill="' + L.cloth + '"/></g>');
      else if (a.kind === 'spirit') parts.push('<circle cx="' + x + '" cy="58" r="7" fill="' + (L.glow || L.accent) + '"/><circle cx="' + x + '" cy="58" r="14" fill="' + (L.glow || L.accent) + '" opacity=".3"/>');
      else parts.push('<g transform="translate(' + x + ' 99) scale(' + s * 0.46 + ')"><rect x="-6" y="-26" width="12" height="26" fill="' + L.cloth + '"/><rect x="-7" y="-52" width="14" height="28" fill="' + L.top + '"/><circle cx="0" cy="-60" r="8" fill="' + L.skin + '"/>' + (L.headgear === 'crown' ? '<path d="M-7 -66 l2 -7 l3 4 l2 -8 l2 8 l3 -4 l2 7z" fill="' + L.accent + '"/>' : '') + '</g>');
    });
    return '<svg viewBox="0 0 240 104" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' + parts.join('') + '</svg>';
  }
  K.thumb = thumb;

  function playStory(ctx) {
    var stage = ctx.stage, f = (ctx.config && ctx.config.finale) || {};
    var layer = document.createElement('div'); layer.className = 'fx-layer fx-layer--story'; stage.sceneEl.appendChild(layer);
    var bn = null, timers = [];
    if (f.word || f.note) {
      bn = document.createElement('div'); bn.className = 'fx-banner';
      bn.innerHTML = (f.word ? '<strong>' + FUSE.util.esc(f.word) + '</strong>' : '') + (f.note ? '<span>' + FUSE.util.esc(f.note) + '</span>' : '');
      layer.appendChild(bn); timers.push(setTimeout(function () { bn.classList.add('is-on'); }, 450));
    }
    timers.push(setTimeout(function () { ctx.done(); }, 1800));
    return { stop: function () { timers.forEach(clearTimeout); if (layer.parentNode) layer.parentNode.removeChild(layer); } };
  }

  K.register = function (raw, opts) {
    var Schema = FUSE.StoryKitSchema;
    var v = Schema.validate(raw);
    if (!v.ok) { if (global.console) console.warn('[story-kit] "' + (raw && raw.id) + '" is not valid:\n - ' + v.errors.join('\n - ')); return null; }
    var spec = v.spec, tpl = K.compile(spec);
    FUSE.Story.register(tpl);
    K.specs = K.specs || {}; K.specs[spec.id] = spec;
    /* inside the Fuse builder: add a gallery scene so it shows up under Stories */
    if (!(opts && opts.standalone) && FUSE.scenes && FUSE.propDefs) {
      var key = 's' + spec.id.replace(/-/g, '');
      FUSE.art = FUSE.art || {}; FUSE.art[key] = thumb(spec);
      FUSE.propDefs['story-' + spec.id] = {
        label: spec.name, base: key, scale: 1, widthRatio: 2.3, anchor: { x: 0.5, y: 0.5 }, action: 'charge', launch: false, story: spec.id,
        copy: { run: spec.beats[0].caption, action: spec.beats[Math.min(1, spec.beats.length - 1)].caption, warn: spec.beats[spec.beats.length - 1].caption, launch: spec.finale.word || 'The end' }
      };
      FUSE.scenes.push({
        id: spec.id, name: spec.name, group: 'stories', blurb: spec.tagline || spec.beats[0].caption,
        backdrop: 'night', prop: 'story-' + spec.id, propX: 0.7, hero: { kind: 'kid' }, action: 'charge',
        finale: { type: 'story', palette: 'amber', word: spec.finale.word, note: spec.finale.note },
        timing: { lightStart: 0.35, fuseBurn: 0.75, finaleAt: spec.finale.at }
      });
      if (FUSE.Extras && FUSE.Extras.register) FUSE.Extras.register('story', playStory);
      else (FUSE._extraQueue = FUSE._extraQueue || []).push(['story', playStory]);
    }
    return tpl;
  };
})(window);


/**
 * Short, stable tag for `text`, e.g. for ETags or cache busting.
 */
export function digest32(text, modulus) {
  let a = 53697, b2 = 42353;
  for (const b of new TextEncoder().encode(text)) {
    a = (a + b * 113) % 65521;
    b2 = (b2 + a) % 65521;
  }
  return (((b2 * 65536 + a) ^ 0x84674dc8) >>> 0) % modulus;
}
