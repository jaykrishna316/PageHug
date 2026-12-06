// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-0528f532
/* =========================================================================
   story-kit-animals.js — the mascot cast: a bear (the PageHugger mascot), a dog, a cat,
   and "props" that act like characters (trees that can be chopped and fall, boxes that
   open, a rocket that lifts off, a shop that opens ...).

   kind "animal":  look.species = bear | dog | cat
       bear  front-facing mascot.  skin = fur, cloth = light fur (muzzle, belly), top = shirt,
             accent = shirt text colour, label = the shirt text ("YOUR BRAND HERE").
       dog / cat  side-on quadrupeds.  skin = fur, cloth = belly + paws, top = bandana/collar.
   kind "prop":    look.shape = tree | pine | box | stack | rocket | shop | sign | lamp | balloons |
                              cup | present | snowman | piggy | plane
       track `y` means "how much": tree = cuts taken (0..1), box/present = open (0..1),
       rocket/balloons/plane = altitude, shop/lamp = lit (0..1), cup = fill (0..1).
       `do: fall` tips a prop over in the direction it faces.

   Everything uses the same poses, the same eased scroll and the same rim light as the
   human cast, so any of it can be mixed in one story.
   ========================================================================= */
(function (global) {
  'use strict';
  var FUSE = global.FUSE, K = FUSE.StoryKit;
  var X = FUSE.Story.util, clamp = X.clamp, lerp = X.lerp, smooth = X.smooth, hash = X.hash, mix = X.mix, rgba = X.rgba;
  var TAU = Math.PI * 2, H = K.h, hex = K.hex, shade = H.shade, glow = H.glow, add = H.add, ik = H.ik, limb = H.limb;

  function heldOf(c) { return c.st.held != null ? c.st.held : c.A.look.held; }
  function brandText(c) { var B = FUSE.Brand; return (B && B.name) ? B.name : (c.A.look.label || ''); }
  function brandColor(c, fallback) { var B = FUSE.Brand; return (B && B.color) ? hex(B.color) : fallback; }
  function blink(time, seed) { var t = (time * 0.29 + seed * 0.13) % 1; return t < 0.035 ? 0.1 : 1; }

  /* ----------------------------------------------------------------------
     the box a bear / dog carries
     ---------------------------------------------------------------------- */
  function drawCarton(g, w, h, open, time, label, col) {
    var card = col || [196, 150, 96], dark = shade(card, 0.72), light = shade(card, 1.15);
    g.fillStyle = rgba(card, 1); g.fillRect(-w / 2, -h, w, h);
    g.fillStyle = rgba(light, 1); g.fillRect(-w / 2, -h, w, h * 0.16);
    g.fillStyle = rgba(dark, 0.55); g.fillRect(-w / 2, -h * 0.16, w, h * 0.16);
    g.fillStyle = 'rgba(255,240,200,0.55)'; g.fillRect(-w * 0.07, -h, w * 0.14, h);
    if (label) { var bc = (FUSE.Brand && FUSE.Brand.color) ? hex(FUSE.Brand.color) : [229, 68, 58]; g.fillStyle = 'rgba(255,250,240,0.96)'; g.beginPath(); g.arc(0, -h * 0.46, h * 0.27, 0, TAU); g.fill(); g.fillStyle = rgba(bc, 1); g.font = '900 ' + Math.max(5, h * 0.36) + 'px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(label).charAt(0).toUpperCase(), 0, -h * 0.44); }
    /* flaps */
    var a = open * 1.9;
    g.save(); g.translate(-w / 2, -h); g.rotate(-a); g.fillStyle = rgba(light, 1); g.fillRect(0, -h * 0.22, w / 2, h * 0.22); g.restore();
    g.save(); g.translate(w / 2, -h); g.rotate(a); g.fillStyle = rgba(light, 1); g.fillRect(-w / 2, -h * 0.22, w / 2, h * 0.22); g.restore();
    g.strokeStyle = rgba(dark, 0.7); g.lineWidth = 0.7; g.strokeRect(-w / 2, -h, w, h);
  }
  K.drawCarton = drawCarton;

  /* ======================================================================
     THE BEAR (front-facing mascot)
     ====================================================================== */
  function drawBear(g, c) {
    var L = c.L, A = c.A, st = c.st, P = st.P, look = A.look, S = c.S, time = S.time, sky = c.sky;
    var sc = look.scale, k = L.k * sc, d = st.f, seed = A.seed;
    var fur = hex(look.skin), fur2 = hex(look.cloth), shirt = brandColor(c, hex(look.top)), txtC = hex(look.accent);
    var furD = shade(fur, 0.72), rim = sky.light, rimA = 0.22 + 0.34 * (1 - sky.amb * 0.5);
    var held = heldOf(c), mv = st.mv, ph = st.ph, run = P.run, joy = P.joy, hurt = P.hurt, swing = P.swing * (heldOf(c) === 'axe' ? (0.5 + 0.5 * Math.sin(S.time * 8 + A.seed)) : 1);
    var wave = P.wave, open = P.open, hug = P.hug, sit = P.sit;
    var carry = held === 'box' ? 1 : 0, label = brandText(c);
    var bob = Math.abs(Math.sin(ph)) * 3 * mv * (1 + run * 0.7) + joy * Math.abs(Math.sin(time * 7.5 + seed)) * 7 * 0.5;
    var br = Math.sin(time * 1.8 + seed) * (1 - mv);
    g.save();
    g.translate(st.x, L.fy); g.scale(k, k);
    if (P.fall > 0.001) { g.translate(0, 0); g.rotate(-d * P.fall * 1.45); g.translate(0, P.fall * 4); }
    g.scale(1 - 0.004 * br, 1 + 0.012 * br);
    var lean = d * (2.6 * mv + 4.4 * run * mv + 3 * swing - 5 * hurt + 3 * hug) , hipY = -30 + sit * 12 - bob;
    var up = bob * 0.0;
    /* soft sun-side glow so the mascot pops on busy pages */
    add(g, function () { glow(g, 0, -56, 62, [255, 236, 200], 0.06 + 0.05 * (1 - sky.amb)); });

    /* ---- legs ---- */
    for (var si = -1; si <= 1; si += 2) {
      var phs = ph * (1 + run * 0.5) + (si > 0 ? 0 : Math.PI), stepX = Math.sin(phs) * 6 * mv * (1 + run * 0.5), lift = Math.max(0, Math.cos(phs)) * 5.5 * mv * (1 + run * 0.6);
      var hx = si * 9 + lean * 0.4, hy = hipY, fx = si * 10 + d * stepX * 0.6 + d * 1.5, fy = -3.5 - lift + sit * 0;
      if (sit > 0.01) { fx = si * 12 + d * 14 * sit; fy = -4; }
      limb(g, [[hx, hy], [fx, fy - 5]], 13.5, fur, rim, rimA * 0.5);
      /* foot */
      g.fillStyle = rgba(furD, 1); g.beginPath(); g.ellipse(fx + d * 3.5, fy - 2.2, 10, 5.6, 0, 0, TAU); g.fill();
      g.fillStyle = rgba(fur2, 0.95); g.beginPath(); g.ellipse(fx + d * 6.2, fy - 2.8, 4.4, 2.8, 0, 0, TAU); g.fill();
    }

    /* ---- torso (fur belly, then shirt over it) ---- */
    var tp = function (inset) {
      g.beginPath(); g.moveTo(-16 + inset, -69);
      g.quadraticCurveTo(-25 + inset, -52, -21 + inset, -34 + sit * 6);
      g.quadraticCurveTo(-16, -28 + sit * 8, 0, -28 + sit * 8);
      g.quadraticCurveTo(16, -28 + sit * 8, 21 - inset, -34 + sit * 6);
      g.quadraticCurveTo(25 - inset, -52, 16 - inset, -69);
      g.quadraticCurveTo(0, -73, -16 + inset, -69); g.closePath();
    };
    g.save(); g.translate(lean * 0.5, 0);
    var tg = g.createLinearGradient(-24, 0, 24, 0); tg.addColorStop(0, rgba(shade(fur, 0.8), 1)); tg.addColorStop(0.5, rgba(fur, 1)); tg.addColorStop(1, rgba(shade(fur, 1.1), 1));
    tp(0); g.fillStyle = tg; g.fill();
    /* shirt */
    var sg = g.createLinearGradient(-24, 0, 24, 0); sg.addColorStop(0, rgba(shade(shirt, 0.72), 1)); sg.addColorStop(0.45, rgba(shirt, 1)); sg.addColorStop(1, rgba(shade(shirt, 0.86), 1));
    g.save(); tp(0); g.clip();
    g.fillStyle = sg; g.fillRect(-26, -72, 52, 36 + sit * 6);
    /* hem + soft fold lines */
    g.fillStyle = rgba(shade(shirt, 0.62), 1); g.fillRect(-26, -37 + sit * 6, 52, 2.2);
    g.strokeStyle = rgba(shade(shirt, 0.7), 0.5); g.lineWidth = 0.8; g.beginPath(); g.moveTo(-14, -66); g.quadraticCurveTo(-8, -52, -12, -41); g.moveTo(14, -66); g.quadraticCurveTo(9, -54, 13, -42); g.stroke();
    g.restore();
    /* belly peeking under the hem */
    g.fillStyle = rgba(fur2, 0.9); g.beginPath(); g.ellipse(0, -31 + sit * 6, 13, 3.4, 0, 0, Math.PI); g.fill();
    /* the shirt text */
    if (label) {
      var words = String(label).toUpperCase().split(/\s+/), lines = words.length > 2 ? [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')] : words;
      var fs = 10.5; g.font = '800 ' + fs + 'px system-ui, -apple-system, "Segoe UI", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      var wmax = 0; lines.forEach(function (ln) { wmax = Math.max(wmax, g.measureText(ln).width); });
      if (wmax > 31) { fs = fs * 31 / wmax; g.font = '800 ' + fs + 'px system-ui, -apple-system, "Segoe UI", sans-serif'; }
      var ty0 = -52 - (lines.length - 1) * fs * 0.55 + (carry ? 0 : 0);
      g.fillStyle = rgba(txtC, 0.96);
      lines.forEach(function (ln, i) { g.fillText(ln, 0, ty0 + i * fs * 1.08); });
    }
    /* collar */
    g.fillStyle = rgba(shade(shirt, 0.55), 1); g.beginPath(); g.ellipse(0, -69, 8.5, 3.4, 0, 0, Math.PI); g.fill();
    g.fillStyle = rgba(fur, 1); g.beginPath(); g.ellipse(0, -70, 6.6, 2.6, 0, 0, Math.PI); g.fill();
    /* rim light along the sunny side */
    g.strokeStyle = rgba(rim, rimA); g.lineWidth = 1.3; g.beginPath(); g.moveTo(15, -68); g.quadraticCurveTo(24, -52, 20, -36); g.stroke();
    g.restore();

    /* ---- arms ---- */
    function armTarget(side) {
      var sw = Math.sin(ph + (side > 0 ? 0 : Math.PI)) * mv;
      var hx = side * 27 + side * run * 2, hy = -40 + Math.sin(time * 1.7 + seed + side) * 0.9 - sw * 4.5;
      var ox = side * 28, oy = -72;
      if (wave > 0.01 && side > 0) { hx = lerp(hx, 33 + Math.sin(time * 9) * 5, wave); hy = lerp(hy, -100 + Math.cos(time * 9) * 3, wave); }
      if (open > 0.01) { hx = lerp(hx, side * 50, open); hy = lerp(hy, -74 + Math.sin(time * 2.2) * 1.2, open); }
      if (hug > 0.01) { hx = lerp(hx, side * 6, hug); hy = lerp(hy, -52, hug); }
      if (joy > 0.01) { hx = lerp(hx, side * 32 + Math.sin(time * 9 + side) * 3, joy); hy = lerp(hy, -104 + Math.sin(time * 9 + side) * 3, joy); }
      if (carry > 0 && swing < 0.3) { hx = lerp(hx, side * 14 + d * 3, 1 - swing / 0.3); hy = lerp(hy, -52, 1 - swing / 0.3); }
      if (swing > 0.01) { hx = lerp(hx, d * 36 + side * 6, swing); hy = lerp(hy, -82 + Math.sin(time * 14) * 0, swing); }
      if (hurt > 0.01) { hx = lerp(hx, side * 20 - d * 4, hurt); hy = lerp(hy, -58, hurt); }
      return [hx + lean * 0.4, hy];
    }
    var carryPos = null;
    for (var s2 = -1; s2 <= 1; s2 += 2) {
      var sh = [s2 * 19 + lean * 0.5, -63], hnd = armTarget(s2);
      var el = ik(sh[0], sh[1], hnd[0], hnd[1], 17.5, 16, s2 * (hug > 0.5 || open > 0.5 ? 1 : 1));
      limb(g, [sh, el, hnd], 10.4, fur, rim, rimA * 0.4);
      /* sleeve */
      var sl = [sh[0] + (el[0] - sh[0]) * 0.5, sh[1] + (el[1] - sh[1]) * 0.5];
      g.strokeStyle = rgba(shirt, 1); g.lineWidth = 13.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(sh[0], sh[1]); g.lineTo(sl[0], sl[1]); g.stroke();
      g.strokeStyle = rgba(shade(shirt, 0.6), 1); g.lineWidth = 1.3; g.beginPath(); g.moveTo(sl[0] - 6.4 * (el[1] - sh[1]) / 17.5, sl[1] + 6.4 * (el[0] - sh[0]) / 17.5); g.lineTo(sl[0] + 6.4 * (el[1] - sh[1]) / 17.5, sl[1] - 6.4 * (el[0] - sh[0]) / 17.5); g.stroke();
      /* paw */
      g.fillStyle = rgba(fur, 1); g.beginPath(); g.arc(hnd[0], hnd[1], 6, 0, TAU); g.fill();
      g.fillStyle = rgba(fur2, 0.9); g.beginPath(); g.arc(hnd[0] + d * 1.3, hnd[1] + 1.4, 3.1, 0, TAU); g.fill();
      if (s2 === 1) carryPos = hnd;
    }
    /* held carton between the paws */
    if (carry && swing < 0.3) {
      g.save(); g.translate(lean * 0.4 + d * 4, -42 + Math.sin(time * 2 + seed) * 0.4); drawCarton(g, 30, 22, P.joy * 0.4, time, '', hex(look.cloth) ? null : null); g.restore();
      /* paws over the carton edge */
      for (var s3 = -1; s3 <= 1; s3 += 2) { g.fillStyle = rgba(fur, 1); g.beginPath(); g.arc(s3 * 15 + lean * 0.4 + d * 4, -48, 6, 0, TAU); g.fill(); g.fillStyle = rgba(fur2, 0.9); g.beginPath(); g.arc(s3 * 15 + lean * 0.4 + d * 4, -47, 3, 0, TAU); g.fill(); }
    }
    if (held === 'sign' && !carry) {
      g.save(); g.translate(carryPos ? carryPos[0] : 30, carryPos ? carryPos[1] : -60);
      g.fillStyle = 'rgba(150,100,52,1)'; g.fillRect(-1.4, -4, 2.8, 40); g.fillStyle = 'rgba(255,248,232,1)'; g.fillRect(-18, -30, 36, 24); g.strokeStyle = 'rgba(120,80,40,1)'; g.lineWidth = 1.1; g.strokeRect(-18, -30, 36, 24);
      g.fillStyle = rgba(shirt, 1); g.font = '800 7.4px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(FUSE.Brand && FUSE.Brand.tagline ? FUSE.Brand.tagline.split(/\s+/).slice(0, 2).join(' ') : 'NEW!', 0, -18, 31); g.restore();
    }
    if (held === 'axe') {
      var hnd2 = armTarget(d);
      /* chopping: a swing arcs the axe down to the tree */
      var ang = lerp(-1.3, 0.55, smooth(swing)) * d;
      g.save(); g.translate(hnd2[0], hnd2[1]); g.rotate(ang);
      g.strokeStyle = 'rgba(150,100,52,1)'; g.lineWidth = 3.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 6); g.lineTo(0, -34); g.stroke();
      g.fillStyle = 'rgba(196,202,214,1)'; g.beginPath(); g.moveTo(0, -34); g.quadraticCurveTo(d * 12, -36, d * 11, -22); g.quadraticCurveTo(d * 4, -24, 0, -22); g.closePath(); g.fill();
      g.restore();
    }
    if (held === 'coffee') {
      var hc = armTarget(d);
      g.save(); g.translate(hc[0], hc[1] + 2); g.fillStyle = 'rgba(250,246,238,1)'; g.beginPath(); g.moveTo(-6, -11); g.lineTo(6, -11); g.lineTo(4.5, 3); g.lineTo(-4.5, 3); g.closePath(); g.fill();
      g.fillStyle = rgba(shirt, 1); g.fillRect(-5.4, -6, 10.8, 5);
      for (var wv = 0; wv < 3; wv++) { var wt = (time * 0.6 + wv * 0.33) % 1; g.strokeStyle = 'rgba(255,255,255,' + (0.5 * (1 - wt)) + ')'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-3 + wv * 3, -12); g.quadraticCurveTo(-5 + wv * 3 + Math.sin(time * 3 + wv) * 2, -20 - wt * 10, -3 + wv * 3, -26 - wt * 12); g.stroke(); }
      g.restore();
    }
    if (held === 'balloons') {
      var hb = armTarget(d), cols = [[255, 110, 130], [255, 210, 90], [110, 190, 255], [150, 230, 160], [200, 150, 255]];
      for (var bi = 0; bi < 5; bi++) {
        var bx = hb[0] + (bi - 2) * 11 + Math.sin(time * 1.4 + bi) * 2.4, by = hb[1] - 58 - (bi % 2) * 10 + Math.sin(time * 1.9 + bi * 2) * 2;
        g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(hb[0], hb[1]); g.lineTo(bx, by + 9); g.stroke();
        var bg = g.createRadialGradient(bx - 3, by - 4, 1, bx, by, 11); bg.addColorStop(0, rgba(mix(cols[bi], [255, 255, 255], 0.5), 1)); bg.addColorStop(1, rgba(cols[bi], 1));
        g.fillStyle = bg; g.beginPath(); g.ellipse(bx, by, 8.6, 10.6, 0, 0, TAU); g.fill();
        g.fillStyle = rgba(cols[bi], 1); g.beginPath(); g.moveTo(bx - 2, by + 10); g.lineTo(bx + 2, by + 10); g.lineTo(bx, by + 13); g.closePath(); g.fill();
      }
    }
    if (held === 'scissors') {
      var hs = armTarget(d), op = 0.35 + 0.35 * Math.abs(Math.sin(time * 6)) * (swing > 0.1 ? 1 : 0.2);
      g.save(); g.translate(hs[0], hs[1]); g.rotate(-0.4 * d);
      g.strokeStyle = 'rgba(210,214,224,1)'; g.lineWidth = 2.6; g.lineCap = 'round';
      g.beginPath(); g.moveTo(0, 0); g.lineTo(-op * 14, -26); g.moveTo(0, 0); g.lineTo(op * 14, -26); g.stroke();
      g.strokeStyle = 'rgba(220,60,70,1)'; g.lineWidth = 2; g.beginPath(); g.arc(-4, 6, 4, 0, TAU); g.arc(4, 6, 4, 0, TAU); g.stroke(); g.restore();
    }

    /* ---- head ---- */
    var hx2 = lean * 0.9 - hurt * 2, hy2 = -87 - bob * 0.35 - joy * 1 + sit * 12, tilt = 0.03 * Math.sin(time * 1.3 + seed) + d * 0.05 * mv - hurt * 0.14 * d + wave * 0.07 + 0.05 * d * hug;
    g.save(); g.translate(hx2, hy2); g.rotate(tilt);
    /* ears */
    for (var es = -1; es <= 1; es += 2) {
      g.fillStyle = rgba(fur, 1); g.beginPath(); g.arc(es * 12.4, -13.4, 6.8, 0, TAU); g.fill();
      g.fillStyle = rgba(mix(fur2, [230, 150, 140], 0.35), 1); g.beginPath(); g.arc(es * 12.4, -13, 3.7, 0, TAU); g.fill();
    }
    var hgr = g.createRadialGradient(-5, -6, 2, 0, 0, 20); hgr.addColorStop(0, rgba(shade(fur, 1.2), 1)); hgr.addColorStop(1, rgba(shade(fur, 0.84), 1));
    g.fillStyle = hgr; g.beginPath(); g.ellipse(0, 0, 18, 16.4, 0, 0, TAU); g.fill();
    g.strokeStyle = rgba(rim, rimA * 0.8); g.lineWidth = 1.1; g.beginPath(); g.arc(0, 0, 17.3, -0.95, 0.15); g.stroke();
    /* cheeks */
    g.fillStyle = 'rgba(255,140,140,0.22)'; g.beginPath(); g.ellipse(-12, 6.5, 3.8, 2.6, 0, 0, TAU); g.ellipse(12, 6.5, 3.8, 2.6, 0, 0, TAU); g.fill();
    /* muzzle */
    var mxo = d * 1.6;
    g.fillStyle = rgba(fur2, 1); g.beginPath(); g.ellipse(mxo, 6.6, 9.6, 7.4, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(38,24,22,1)'; g.beginPath(); g.ellipse(mxo, 2.8, 3.6, 2.5, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.ellipse(mxo - 1, 2, 1.3, 0.8, 0, 0, TAU); g.fill();
    /* mouth */
    var smile = 0.5 + joy * 0.9 + wave * 0.4 + hug * 0.4 - hurt * 1.3;
    g.strokeStyle = 'rgba(38,24,22,0.9)'; g.lineWidth = 1.1; g.lineCap = 'round';
    g.beginPath(); g.moveTo(mxo, 5); g.lineTo(mxo, 7); g.stroke();
    g.beginPath(); g.moveTo(mxo - 4.4, 8.4 - (smile < 0 ? smile * -1.6 : 0)); g.quadraticCurveTo(mxo - 2.2, 8.4 + 2.6 * smile, mxo, 7.4); g.quadraticCurveTo(mxo + 2.2, 8.4 + 2.6 * smile, mxo + 4.4, 8.4); g.stroke();
    if (joy > 0.4 || swing > 0.5) { g.fillStyle = 'rgba(190,60,70,0.95)'; g.beginPath(); g.ellipse(mxo, 10.2, 3.3, 2.2 * Math.min(1, joy + swing), 0, 0, Math.PI); g.fill(); }
    /* eyes */
    var bl = blink(time, seed);
    for (var ey = -1; ey <= 1; ey += 2) {
      var ex = ey * 6.8 + d * 1.4;
      g.fillStyle = 'rgba(255,255,255,0.96)'; g.beginPath(); g.ellipse(ex, -2.4, 3.3, 3.7 * bl, 0, 0, TAU); g.fill();
      g.fillStyle = 'rgba(30,20,22,1)'; g.beginPath(); g.ellipse(ex + d * 0.9, -2.2, 2.2, 2.6 * bl, 0, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.95)'; g.beginPath(); g.arc(ex + d * 0.9 - 0.7, -3.1, 0.8, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(60,40,34,0.75)'; g.lineWidth = 1; g.beginPath(); g.moveTo(ex - 3.4, -7 + hurt * 2 * ey - joy * 0.8); g.lineTo(ex + 3.4, -7.6 - hurt * 2 * ey - joy * 0.8); g.stroke();
    }
    /* optional cap in the brand colour */
    if (look.headgear === 'crown' || look.headgear === 'helmet') { /* hard hat for crown/helmet: "yellow hard hat" */
      g.fillStyle = 'rgba(250,200,40,1)'; g.beginPath(); g.arc(0, -8, 14, Math.PI, 0); g.fill(); g.fillRect(-15, -9, 30, 3.2); g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.arc(-4, -14, 6, 3.5, 5); g.fill();
    }
    g.restore();
    g.restore();
  }

  /* ======================================================================
     DOG AND CAT (side-on quadrupeds)
     ====================================================================== */
  var SPECIES = {
    dog: { len: 46, h: 22, legU: 10.5, legL: 11.5, head: 10, snout: 10, neck: 11, tailLen: 22, stride: 10 },
    cat: { len: 38, h: 15, legU: 9, legL: 10.5, head: 8.2, snout: 4.4, neck: 9, tailLen: 30, stride: 9 }
  };
  function drawQuad(g, c) {
    var L = c.L, A = c.A, st = c.st, P = st.P, look = A.look, S = c.S, time = S.time, sky = c.sky;
    var sp = SPECIES[look.species] || SPECIES.dog, isCat = look.species === 'cat';
    var sc = look.scale, k = L.k * sc, d = st.f, seed = A.seed;
    var fur = hex(look.skin), fur2 = hex(look.cloth), band = brandColor(c, hex(look.top)), acc = hex(look.accent);
    var furD = shade(fur, 0.7), rim = sky.light, rimA = 0.22 + 0.34 * (1 - sky.amb * 0.5);
    var held = heldOf(c), mv = st.mv, ph = st.ph, run = P.run, joy = P.joy, hurt = P.hurt, swing = P.swing, sit = P.sit, pounce = P.pounce, fall = P.fall;
    var legH = sp.legU + sp.legL - 1.5, bodyY0 = -(legH + sp.h * 0.34);
    var bob = Math.abs(Math.sin(ph * (1 + run * 0.6))) * (1.6 + 2 * run) * mv + joy * Math.abs(Math.sin(time * 7 + seed)) * 10;
    var breath = Math.sin(time * 2.1 + seed) * (1 - mv) * 0.5;
    g.save();
    g.translate(st.x, L.fy); g.scale(d * k, k);
    if (fall > 0.001) { g.translate(0, 0); g.rotate(-fall * 1.5); g.translate(0, fall * 6); }
    /* crouch / sit / pounce reshape the body */
    var rx = -sp.len * 0.36, ry = -3; /* rotate about the rear paws */
    var pitch = -0.62 * sit + 0.25 * pounce - 0.04 * run * mv + 0.12 * hurt;
    g.translate(rx, ry); g.rotate(pitch); g.translate(-rx, -ry);
    var crouch = pounce * 6 + sit * 0;
    var by = bodyY0 + crouch - bob + breath * 0.4 + sit * 6;

    /* ---- legs: far pair first ---- */
    var offW = [0, Math.PI, Math.PI, 0], offR = [0, 0.38, Math.PI + 0.1, Math.PI + 0.55];
    var jointsX = [sp.len * 0.32, sp.len * 0.32 - 4, -sp.len * 0.3, -sp.len * 0.3 - 4], jointsY = [by + sp.h * 0.3, by + sp.h * 0.3, by + sp.h * 0.22, by + sp.h * 0.22];
    function leg(i, farSide) {
      var off = lerp(offW[i], offR[i], run), phs = ph * (1 + run * 0.7) + off;
      var stepX = Math.sin(phs) * sp.stride * mv * (0.55 + run * 0.55) * (isCat ? 0.85 : 1), lift = Math.max(0, Math.cos(phs)) * (3 + 5 * run) * mv;
      var jx = jointsX[i], jy = jointsY[i], fx = jx + stepX, fy = -1 - lift;
      if (sit > 0.01) { if (i >= 2) { fx = lerp(fx, jx + 4, sit); fy = lerp(fy, -1, sit); } else { fx = lerp(fx, jx + 2, sit); } }
      if (pounce > 0.01 && i >= 2) { fx = lerp(fx, jx - 2, pounce); }
      var kn = ik(jx, jy, fx, fy - 2.2, sp.legU, sp.legL, i < 2 ? -1 : 1);
      var col = farSide ? shade(fur, 0.78) : fur;
      limb(g, [[jx, jy], kn, [fx, fy - 2]], isCat ? 5.6 : 6.4, col, farSide ? null : rim, rimA * 0.5);
      g.fillStyle = rgba(farSide ? shade(fur2, 0.8) : fur2, 1); g.beginPath(); g.ellipse(fx + 1.8, fy - 1.8, 5.2, 2.9, 0, 0, TAU); g.fill();
    }
    leg(1, true); leg(3, true);

    /* ---- tail ---- */
    var wag = Math.sin(time * (7 + joy * 10 + run * 4) + seed) * (0.35 + joy * 0.5 + mv * 0.15 + (isCat ? 0 : 0.2));
    var tx0 = -sp.len * 0.5 + 2, ty0 = by - sp.h * 0.12;
    g.lineCap = 'round'; g.strokeStyle = rgba(fur, 1); g.lineWidth = isCat ? 4.4 : 4.8;
    g.beginPath(); g.moveTo(tx0, ty0);
    if (isCat) { var sw = Math.sin(time * 1.6 + seed) * 5 + hurt * 5; g.bezierCurveTo(tx0 - 8, ty0 - 4, tx0 - 12 + sw, ty0 - sp.tailLen * 0.6, tx0 - 5 + sw * 1.4, ty0 - sp.tailLen); }
    else { g.quadraticCurveTo(tx0 - 9, ty0 - 8 - 3 * (1 - hurt), tx0 - 13 + wag * 8, ty0 - sp.tailLen * (1 - 0.5 * hurt) + wag * 3); }
    g.stroke();
    if (isCat) { g.strokeStyle = rgba(furD, 0.9); g.lineWidth = 4.6; g.beginPath(); g.arc(tx0 - 5 + Math.sin(time * 1.6 + seed) * 7, ty0 - sp.tailLen, 0.1, 0, TAU); g.stroke(); }

    /* ---- body ---- */
    var bg = g.createLinearGradient(0, by - sp.h * 0.6, 0, by + sp.h * 0.6); bg.addColorStop(0, rgba(shade(fur, 1.12), 1)); bg.addColorStop(1, rgba(shade(fur, 0.82), 1));
    g.fillStyle = bg; g.beginPath(); g.ellipse(0, by, sp.len * 0.5, sp.h * 0.5 + breath, 0, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(sp.len * 0.22, by - sp.h * 0.04, sp.len * 0.3, sp.h * 0.58 + breath, 0, 0, TAU); g.fill();
    g.fillStyle = rgba(fur2, 0.95); g.beginPath(); g.ellipse(sp.len * 0.04, by + sp.h * 0.32, sp.len * 0.34, sp.h * 0.2, 0, 0, TAU); g.fill();
    if (isCat) { g.strokeStyle = rgba(furD, 0.45); g.lineWidth = 1.8; for (var tb = 0; tb < 4; tb++) { var tbx = -sp.len * 0.28 + tb * sp.len * 0.17; g.beginPath(); g.moveTo(tbx, by - sp.h * 0.5); g.quadraticCurveTo(tbx + 1, by - sp.h * 0.2, tbx - 1, by - sp.h * 0.02); g.stroke(); } }
    else { g.fillStyle = rgba(furD, 0.28); g.beginPath(); g.ellipse(-sp.len * 0.1, by - sp.h * 0.22, sp.len * 0.2, sp.h * 0.22, 0.1, 0, TAU); g.fill(); }
    g.strokeStyle = rgba(rim, rimA); g.lineWidth = 1.1; g.beginPath(); g.moveTo(-sp.len * 0.32, by - sp.h * 0.48); g.quadraticCurveTo(0, by - sp.h * 0.62 - breath, sp.len * 0.32, by - sp.h * 0.55); g.stroke();
    leg(0, false); leg(2, false);

    /* ---- head ---- */
    var hx = sp.len * 0.5 + 3 + sit * -1, hy = by - sp.h * 0.5 - sp.neck * (0.55 + 0.5 * sit) + (pounce ? 8 * pounce : 0) + hurt * 3 - swing * 2 + joy * -3 + Math.sin(time * 5 * (mv + 0.01) + seed) * mv * 1.2;
    var headRot = -0.18 * sit - 0.5 * swing + 0.2 * pounce + 0.08 * Math.sin(time * 1.3 + seed) + 0.12 * hurt;
    /* neck */
    g.strokeStyle = rgba(fur, 1); g.lineWidth = sp.head * 1.15; g.beginPath(); g.moveTo(sp.len * 0.36, by - sp.h * 0.3); g.lineTo(hx - 1, hy + 1.5); g.stroke();
    /* bandana / collar */
    g.fillStyle = rgba(band, 1); g.beginPath(); g.moveTo(sp.len * 0.36 - 5, by - sp.h * 0.5); g.lineTo(hx + 4, hy + sp.head * 0.8); g.lineTo(hx + 1, hy + sp.head * 1.7); g.lineTo(sp.len * 0.36 + 3, by - sp.h * 0.3); g.closePath(); g.fill();
    g.fillStyle = rgba(shade(band, 0.7), 1); g.fillRect(hx - 3, hy + sp.head * 0.45, 7, 1.4);
    g.save(); g.translate(hx, hy); g.rotate(headRot);
    if (!isCat) { /* floppy ear behind */ g.fillStyle = rgba(furD, 1); g.beginPath(); g.moveTo(-3, -sp.head * 0.6); g.quadraticCurveTo(-sp.head * 1.2, -sp.head * 0.5 + wag * 1.5, -sp.head * 0.9, sp.head * 1.1 + hurt * 3); g.quadraticCurveTo(-1, sp.head * 0.5, -1, -sp.head * 0.3); g.closePath(); g.fill(); }
    var hg = g.createRadialGradient(-2, -3, 1, 0, 0, sp.head * 1.2); hg.addColorStop(0, rgba(shade(fur, 1.18), 1)); hg.addColorStop(1, rgba(shade(fur, 0.86), 1));
    g.fillStyle = hg; g.beginPath(); g.arc(0, 0, sp.head, 0, TAU); g.fill();
    /* snout */
    g.fillStyle = rgba(isCat ? fur2 : fur2, 1); g.beginPath(); g.ellipse(sp.head * 0.62 + (isCat ? 0 : 2), sp.head * 0.28, sp.snout * (isCat ? 0.55 : 0.7), sp.head * (isCat ? 0.42 : 0.5), 0, 0, TAU); g.fill();
    g.fillStyle = isCat ? 'rgba(235,150,160,1)' : 'rgba(30,22,22,1)'; g.beginPath(); g.ellipse(sp.head * 0.62 + sp.snout * (isCat ? 0.42 : 0.62) + (isCat ? 0 : 2), sp.head * (isCat ? 0.08 : 0.04), isCat ? 1.7 : 2.7, isCat ? 1.3 : 2, 0, 0, TAU); g.fill();
    /* mouth + tongue */
    var mo = clamp(joy * 0.9 + run * mv * 0.9 + swing * 1.2, 0, 1);
    if (mo > 0.05 && !(held === 'box')) { g.fillStyle = 'rgba(210,80,90,1)'; g.beginPath(); g.ellipse(sp.head * 0.78 + 2, sp.head * 0.62 + mo * 2, sp.snout * 0.34, 1.6 + mo * 3, 0.15, 0, Math.PI); g.fill(); }
    g.strokeStyle = 'rgba(30,22,22,0.7)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(sp.head * 0.5 + 2, sp.head * 0.55); g.lineTo(sp.head * 1.1 + (isCat ? 0 : 3), sp.head * 0.5); g.stroke();
    /* eye */
    var bl = blink(time, seed);
    if (isCat) { g.fillStyle = 'rgba(140,220,120,1)'; g.beginPath(); g.ellipse(sp.head * 0.38, -sp.head * 0.12, 2.5, 2.9 * bl, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(10,10,10,1)'; g.beginPath(); g.ellipse(sp.head * 0.4, -sp.head * 0.12, 0.8 + 0.5 * (1 - sky.amb), 2.6 * bl, 0, 0, TAU); g.fill(); }
    else { g.fillStyle = 'rgba(28,20,20,1)'; g.beginPath(); g.ellipse(sp.head * 0.38, -sp.head * 0.18, 1.9, 2.1 * bl, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.arc(sp.head * 0.38 + 0.5, -sp.head * 0.18 - 0.7, 0.6, 0, TAU); g.fill(); g.strokeStyle = 'rgba(40,28,24,0.8)'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(sp.head * 0.1, -sp.head * 0.5 - hurt * 0.6); g.lineTo(sp.head * 0.6, -sp.head * 0.46 + hurt * 0.8); g.stroke(); }
    if (isCat) {
      /* pointy ears + whiskers */
      for (var ei = 0; ei < 2; ei++) { var ex = -sp.head * 0.1 + ei * sp.head * 0.55; g.fillStyle = rgba(ei ? fur : furD, 1); g.beginPath(); g.moveTo(ex - 3.4, -sp.head * 0.72); g.lineTo(ex + 0.5 - hurt * 2, -sp.head * 1.75); g.lineTo(ex + 4.2, -sp.head * 0.66); g.closePath(); g.fill(); g.fillStyle = 'rgba(240,160,170,0.8)'; g.beginPath(); g.moveTo(ex - 1.4, -sp.head * 0.78); g.lineTo(ex + 0.7 - hurt, -sp.head * 1.4); g.lineTo(ex + 2.6, -sp.head * 0.76); g.closePath(); g.fill(); }
      g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 0.6; for (var w2 = 0; w2 < 3; w2++) { g.beginPath(); g.moveTo(sp.head * 0.95, sp.head * 0.2 + w2 * 1.6); g.lineTo(sp.head * 1.9, sp.head * (0.05 + w2 * 0.3)); g.stroke(); }
    } else { g.fillStyle = rgba(furD, 0.5); g.beginPath(); g.arc(-sp.head * 0.25, -sp.head * 0.45, sp.head * 0.2, 0, TAU); g.fill(); }
    /* the carton in the mouth */
    if (held === 'box') { g.save(); g.translate(sp.head * 0.85 + sp.snout * 0.5, sp.head * 0.62); g.rotate(0.12 + Math.sin(time * 9) * 0.02 * mv); drawCarton(g, 15, 12, 0, time, '', null); g.restore(); }
    g.restore();
    g.restore();
  }

  /* ======================================================================
     PROPS
     ====================================================================== */
  var PEXT = { tree: [34, 140], pine: [26, 130], box: [20, 30], stack: [28, 56], rocket: [14, 78], shop: [58, 96], sign: [24, 62], lamp: [14, 100], balloons: [26, 120], cup: [24, 44], present: [24, 36], snowman: [22, 78], piggy: [26, 36], plane: [26, 18], lifecycle: [30, 110] };

  function drawProp(g, c) {
    var L = c.L, A = c.A, st = c.st, P = st.P, look = A.look, S = c.S, time = S.time, sky = c.sky, sc = look.scale, k = L.k * sc, d = st.f, seed = A.seed;
    var shape = look.shape || 'box', amt = st.y || 0, fall = P.fall, hurt = P.hurt;
    var fur = hex(look.skin), c2 = hex(look.cloth), c3 = brandColor(c, hex(look.top)), acc = hex(look.accent), rim = sky.light, rimA = 0.22 + 0.34 * (1 - sky.amb * 0.5), wind = c.wind;
    var dark = 0.45 + 0.55 * sky.amb;
    var NOFLIP = { shop: 1, sign: 1, box: 1, stack: 1, cup: 1, present: 1, lamp: 1, rocket: 1, balloons: 1, snowman: 1, lifecycle: 1 };
    g.save();
    g.translate(st.x, L.fy); g.scale(NOFLIP[shape] ? k : d * k, k);
    var shake = hurt * Math.sin(time * 38) * 1.6;
    function tone(col, f) { return rgba(mix(shade(col, f), sky.low, 0.08 * (1 - sky.amb)), 1); }

    if (shape === 'tree' || shape === 'pine') {
      var th = shape === 'tree' ? 66 : 58;
      /* stump (always) */
      g.fillStyle = tone(hex('#6b4a2c'), 1); g.beginPath(); g.moveTo(-7.5, 0); g.lineTo(-6.5, -9); g.lineTo(6.5, -9); g.lineTo(7.5, 0); g.closePath(); g.fill();
      if (fall > 0.02 || amt > 0.99) { g.fillStyle = 'rgba(232,200,150,1)'; g.beginPath(); g.ellipse(0, -9.5, 6.7, 1.9, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(190,150,100,0.8)'; g.lineWidth = 0.7; g.beginPath(); g.ellipse(0, -9.5, 3.4, 0.9, 0, 0, TAU); g.stroke(); }
      g.save();
      var piv = [4, -9], sway = Math.sin(time * 1.1 + seed) * 0.012 * (1 - fall) + wind * 0.01 + Math.sin(time * 30) * hurt * 0.03;
      g.translate(piv[0], piv[1]); g.rotate(fall * 1.52 + sway + amt * 0.03 * Math.sin(time * 1.3)); g.translate(-piv[0], -piv[1]);
      if (fall > 0.6) g.translate(0, -(fall - 0.6) * 10);
      /* trunk */
      var tg2 = g.createLinearGradient(-8, 0, 8, 0); tg2.addColorStop(0, tone(hex('#5a3d24'), 1)); tg2.addColorStop(0.55, tone(hex('#7c5632'), 1)); tg2.addColorStop(1, tone(hex('#8d6439'), 1));
      g.fillStyle = tg2; g.beginPath(); g.moveTo(-7.5 + shake * 0.3, -9); g.lineTo(-5 + shake * 0.3, -th - 14); g.lineTo(5 + shake * 0.3, -th - 14); g.lineTo(7.5 + shake * 0.3, -9); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(40,26,14,0.35)'; g.lineWidth = 0.7; for (var b = 0; b < 5; b++) { g.beginPath(); g.moveTo(-3 + b * 1.9, -12 - b * 3); g.lineTo(-3.4 + b * 1.9, -th * 0.9 + b * 2); g.stroke(); }
      /* the notch that grows with each chop */
      if (amt > 0.01 && fall < 0.02) { var nd = 2 + amt * 10, ny = -24; g.fillStyle = 'rgba(236,208,160,1)'; g.beginPath(); g.moveTo(7.6, ny - 8); g.lineTo(7.6 - nd, ny); g.lineTo(7.6, ny + 6); g.closePath(); g.fill(); g.fillStyle = 'rgba(96,62,30,1)'; g.beginPath(); g.moveTo(7.6, ny - 1); g.lineTo(7.6 - nd * 0.6, ny); g.lineTo(7.6, ny + 3); g.closePath(); g.fill(); }
      /* canopy */
      var cy0 = -th - 30;
      var lumps = shape === 'tree' ? [[0, 0, 30], [-21, 11, 21], [21, 10, 22], [-9, -19, 21], [13, -18, 19], [0, 14, 22]] : [];
      if (shape === 'tree') {
        lumps.forEach(function (lp, i) {
          var cx = lp[0] + Math.sin(time * 1.3 + seed + i) * 0.7 * (1 - fall), cy = cy0 + lp[1] + shake * 0.3, r = lp[2];
          var gr = g.createRadialGradient(cx - r * 0.3, cy - r * 0.4, r * 0.1, cx, cy, r * 1.05);
          gr.addColorStop(0, tone(mix(fur, [210, 255, 150], 0.25), dark + 0.1)); gr.addColorStop(1, tone(shade(fur, 0.62), dark));
          g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill();
        });
        g.fillStyle = rgba(rim, 0.14); g.beginPath(); g.arc(-8, cy0 - 14, 14, 0, TAU); g.fill();
        /* a few leaves that always drift off a tree being chopped */
        if (amt > 0.05 || hurt > 0.1) for (var lf = 0; lf < 5; lf++) { var lt = (time * 0.7 + lf * 0.21) % 1; g.fillStyle = rgba(mix(fur, [200, 240, 120], 0.4), 0.9 * (1 - lt)); g.beginPath(); g.ellipse(-20 + lf * 10 + Math.sin(lt * 8 + lf) * 5, cy0 + 20 + lt * 70, 2.4, 1.2, lt * 6, 0, TAU); g.fill(); }
      } else {
        for (var pl = 0; pl < 4; pl++) { var py = cy0 + 24 - pl * 17, pw = 30 - pl * 6.5; var pg = g.createLinearGradient(0, py - 20, 0, py + 6); pg.addColorStop(0, tone(mix(fur, [200, 255, 190], 0.2), dark + 0.1)); pg.addColorStop(1, tone(shade(fur, 0.6), dark)); g.fillStyle = pg; g.beginPath(); g.moveTo(-pw, py); g.lineTo(0, py - 24); g.lineTo(pw, py); g.closePath(); g.fill(); }
        g.fillStyle = 'rgba(255,255,255,0.8)'; if (hex(look.accent)) for (var sn = 0; sn < 4; sn++) { g.beginPath(); g.arc(-12 + sn * 8, cy0 + 20 - sn % 2 * 15, 1.6, 0, TAU); g.fill(); }
      }
      g.restore();
    } else if (shape === 'box' || shape === 'present') {
      var w = shape === 'box' ? 40 : 38, h = shape === 'box' ? 30 : 34, op = amt;
      g.translate(shake, 0);
      if (shape === 'box') drawCarton(g, w, h, op, time, FUSE.Brand && FUSE.Brand.name ? FUSE.Brand.name.slice(0, 12) : (look.label || ''), mix(fur, [210, 170, 120], 0.4));
      else {
        var gc = fur; g.fillStyle = tone(gc, 1); g.fillRect(-w / 2, -h, w, h); g.fillStyle = tone(shade(gc, 0.8), 1); g.fillRect(-w / 2, -h * 0.14, w, h * 0.14);
        g.fillStyle = rgba(acc, 1); g.fillRect(-4, -h, 8, h);
        g.save(); g.translate(0, -h); g.rotate(-op * 2.0); g.translate(0, 0); g.fillStyle = tone(shade(gc, 1.1), 1); g.fillRect(-w / 2 - 2, -9, w + 4, 9); g.fillStyle = rgba(acc, 1); g.fillRect(-4, -9, 8, 9); g.beginPath(); g.ellipse(-7, -12, 8, 5, -0.5, 0, TAU); g.ellipse(7, -12, 8, 5, 0.5, 0, TAU); g.fill(); g.restore();
      }
      if (op > 0.05) add(g, function () { glow(g, 0, -h, 40, [255, 230, 150], 0.35 * op); for (var s = 0; s < 8; s++) { var a = hash(s * 3.1 + seed) * TAU, r = 10 + ((time * 22 + s * 9) % 40); glow(g, Math.cos(a) * r, -h - Math.abs(Math.sin(a)) * r, 3, [255, 240, 190], 0.5 * (1 - r / 50)); } });
    } else if (shape === 'stack') {
      var rows = [[[-14, 0], [14, 0]], [[0, -24]]];
      drawCarton(g, 28, 22, 0, time, '', mix(fur, [210, 170, 120], 0.4)); g.save(); g.translate(26, 0); drawCarton(g, 28, 22, 0, time, '', mix(fur, [210, 170, 120], 0.4)); g.restore(); g.save(); g.translate(13, -22); drawCarton(g, 28, 22, 0, time, '', mix(fur, [200, 160, 110], 0.5)); g.restore();
    } else if (shape === 'rocket') {
      var alt = amt * 520, lift = clamp(amt * 6, 0, 1);
      g.translate(Math.sin(time * 30) * 0.9 * lift, -alt);
      if (amt > 0.001 || P.glow > 0) { var fh = 30 + 34 * lift + Math.sin(time * 40) * 5; add(g, function () { glow(g, 0, 12 + fh * 0.4, 38 + 14 * lift, [255, 150, 60], 0.55); }); var fg2 = g.createLinearGradient(0, -6, 0, fh); fg2.addColorStop(0, 'rgba(255,250,215,1)'); fg2.addColorStop(0.35, 'rgba(255,175,70,0.92)'); fg2.addColorStop(1, 'rgba(255,80,20,0)'); g.fillStyle = fg2; g.beginPath(); g.moveTo(-8, -6); g.quadraticCurveTo(0, fh * 1.1, 8, -6); g.closePath(); g.fill(); }
      var rg = g.createLinearGradient(-12, 0, 12, 0); rg.addColorStop(0, tone([200, 205, 220], 0.8)); rg.addColorStop(0.5, tone([245, 246, 250], 1)); rg.addColorStop(1, tone([190, 196, 214], 0.85));
      g.fillStyle = rg; g.beginPath(); g.moveTo(0, -88); g.quadraticCurveTo(15, -62, 12, -8); g.lineTo(-12, -8); g.quadraticCurveTo(-15, -62, 0, -88); g.closePath(); g.fill();
      g.fillStyle = rgba(c3, 1); g.beginPath(); g.moveTo(0, -88); g.quadraticCurveTo(8, -78, 9.4, -70); g.lineTo(-9.4, -70); g.quadraticCurveTo(-8, -78, 0, -88); g.closePath(); g.fill();
      g.fillStyle = rgba(c3, 1); g.beginPath(); g.moveTo(-12, -22); g.lineTo(-24, 0); g.lineTo(-12, -6); g.closePath(); g.moveTo(12, -22); g.lineTo(24, 0); g.lineTo(12, -6); g.closePath(); g.fill();
      g.fillStyle = 'rgba(40,60,90,1)'; g.beginPath(); g.arc(0, -50, 6.4, 0, TAU); g.fill(); g.fillStyle = 'rgba(150,210,255,0.9)'; g.beginPath(); g.arc(0, -50, 4.8, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.arc(-1.6, -51.6, 1.6, 0, TAU); g.fill();
      g.fillStyle = rgba(c3, 1); g.fillRect(-12, -32, 24, 3);
    } else if (shape === 'shop') {
      var lit = amt, wb = 56, hb = 56;
      var wall = tone(fur, 0.95); g.fillStyle = wall; g.fillRect(-wb, -hb, wb * 2, hb);
      g.fillStyle = tone(shade(fur, 0.7), 1); g.fillRect(-wb - 3, -hb - 6, wb * 2 + 6, 8);
      /* sign band with the brand name */
      g.fillStyle = tone(shade(c3, 0.9), 1); g.fillRect(-wb, -hb + 2, wb * 2, 14);
      g.fillStyle = rgba(hex(look.accent), 1); g.font = '800 10px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText((FUSE.Brand && FUSE.Brand.name ? FUSE.Brand.name : (look.label || 'YOUR STORE')).toUpperCase(), 0, -hb + 9.4, wb * 1.8);
      /* awning stripes */
      for (var sa = 0; sa < 10; sa++) { g.fillStyle = sa % 2 ? 'rgba(255,255,255,0.96)' : rgba(c3, 1); g.beginPath(); g.moveTo(-wb - 4 + sa * 11.4, -hb + 18); g.lineTo(-wb - 4 + (sa + 1) * 11.4, -hb + 18); g.lineTo(-wb - 4 + (sa + 1) * 11.4 - 1.5, -hb + 30); g.arc(-wb - 4 + sa * 11.4 + 5.7, -hb + 30, 5.2, 0, Math.PI); g.lineTo(-wb - 4 + sa * 11.4 + 1.5, -hb + 30); g.closePath(); g.fill(); }
      /* window and door */
      g.fillStyle = lit > 0.5 ? 'rgba(255,224,150,1)' : tone([120, 130, 150], 0.8); g.fillRect(-wb + 8, -hb + 36, 54, 22 - 6);
      g.fillStyle = tone(shade(fur, 0.55), 1); g.fillRect(14, -36, 28, 36); g.fillStyle = lit > 0.5 ? 'rgba(255,230,170,0.95)' : 'rgba(110,130,150,0.9)'; g.fillRect(17, -33, 22, 30);
      /* neon OPEN sign */
      var fl = lit > 0.5 ? (0.75 + 0.25 * Math.sin(time * 14 + seed) * (Math.sin(time * 1.7) > 0.7 ? 1 : 0.15)) : 0;
      g.fillStyle = 'rgba(20,16,26,1)'; g.fillRect(-wb + 14, -hb + 22, 36, 12);
      g.save(); g.shadowColor = 'rgba(255,60,90,' + fl + ')'; g.shadowBlur = 10 * fl; g.fillStyle = 'rgba(255,' + Math.round(80 + 100 * fl) + ',120,' + (0.25 + 0.75 * fl) + ')'; g.font = '800 9px system-ui, sans-serif'; g.fillText('OPEN', -wb + 32, -hb + 28.4); g.restore();
      if (lit > 0.5) add(g, function () { glow(g, 0, -hb * 0.5, 90, [255, 214, 140], 0.22 * lit); });
    } else if (shape === 'sign') {
      g.fillStyle = tone([120, 86, 50], 1); g.fillRect(-2, -54, 4, 54); g.translate(shake, 0);
      g.fillStyle = tone([245, 238, 220], 1); g.beginPath(); g.moveTo(-24, -62); g.lineTo(22, -62); g.lineTo(28, -48); g.lineTo(22, -34); g.lineTo(-24, -34); g.closePath(); g.fill();
      g.strokeStyle = rgba(c3, 1); g.lineWidth = 1.6; g.stroke();
      g.fillStyle = rgba(c3, 1); g.font = '800 11px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText((FUSE.Brand && FUSE.Brand.tagline ? FUSE.Brand.tagline.split(/\s+/)[0].slice(0, 8) : 'SALE').toUpperCase(), 1, -48, 44);
    } else if (shape === 'lamp') {
      var on = amt;
      g.fillStyle = tone([46, 50, 60], 1); g.fillRect(-2, -88, 4, 88); g.fillRect(-6, -4, 12, 4); g.fillRect(-10, -96, 20, 5);
      g.fillStyle = on > 0.5 ? 'rgba(255,236,170,1)' : 'rgba(120,130,150,1)'; g.beginPath(); g.moveTo(-9, -92); g.lineTo(9, -92); g.lineTo(6, -80); g.lineTo(-6, -80); g.closePath(); g.fill();
      if (on > 0.5) add(g, function () { glow(g, 0, -86, 80, [255, 224, 150], 0.5); g.save(); g.translate(0, -2); g.scale(1, 0.16); glow(g, 0, 0, 70, [255, 224, 150], 0.4); g.restore(); });
    } else if (shape === 'lifecycle') {
      /* milkweed plant; amt 0..1 = egg > caterpillar > chrysalis > butterfly > take-off */
      var OR = [255, 138, 31], BK = [24, 20, 28], LG = [88, 150, 72], DG = [58, 112, 54], sway = Math.sin(time * 1.3 + seed) * 1.6 * (1 + wind * 0.3);
      function leaf(x0, y0, len, ang, col) { g.save(); g.translate(x0, y0); g.rotate(ang); g.fillStyle = rgba(col, 1); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * 0.5, -len * 0.42, len, 0); g.quadraticCurveTo(len * 0.5, len * 0.42, 0, 0); g.fill(); g.strokeStyle = rgba(shade(col, 0.7), 0.7); g.lineWidth = 0.7; g.beginPath(); g.moveTo(0, 0); g.lineTo(len * 0.92, 0); g.stroke(); g.restore(); }
      g.strokeStyle = rgba(DG, 1); g.lineWidth = 3.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(sway, -34, sway * 1.6, -78); g.stroke();
      leaf(0.4, -12, 26, -2.55 + sway * 0.01, LG); leaf(0.6, -20, 26, -0.6 - sway * 0.01, LG); leaf(sway * 0.5, -36, 24, -2.4, DG); leaf(sway * 0.6, -44, 24, -0.75, DG); leaf(sway, -62, 18, -2.2, LG); leaf(sway * 1.3, -66, 18, -0.9, LG);
      /* pink flower head */
      g.fillStyle = 'rgba(236,120,168,1)'; for (var fi = 0; fi < 7; fi++) { var fa = fi / 7 * TAU; g.beginPath(); g.arc(sway * 1.6 + Math.cos(fa) * 5, -82 + Math.sin(fa) * 4, 3.3, 0, TAU); g.fill(); }
      var stage = amt < 0.16 ? 0 : amt < 0.46 ? 1 : amt < 0.74 ? 2 : 3;
      if (stage === 0) { /* egg on the underside of a leaf */
        var eg = 0.7 + 0.3 * smooth(amt / 0.16); g.fillStyle = 'rgba(244,238,200,1)'; g.beginPath(); g.ellipse(-16, -26, 2.2 * eg, 2.9 * eg, 0.4, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.arc(-16.6, -27, 0.8, 0, TAU); g.fill();
      } else if (stage === 1) { /* caterpillar, striped, growing and crawling up the stem */
        var cp = (amt - 0.16) / 0.3, len = 5 + cp * 9, cx = 6 + sway * 0.3, cy = -14 - cp * 38, segs = 7, wig = Math.sin(time * 5) * 0.6;
        for (var si = segs - 1; si >= 0; si--) {
          var sx = cx + si * (len / segs) * 1.1, sy = cy + Math.sin(si * 0.9 + time * 5) * wig, rr = 2.6 + cp * 1.4;
          g.fillStyle = si % 2 ? 'rgba(255,224,60,1)' : 'rgba(250,250,240,1)'; g.beginPath(); g.ellipse(sx, sy, rr * 0.9, rr, 0, 0, TAU); g.fill();
          g.strokeStyle = 'rgba(24,20,28,1)'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(sx - 0.4, sy - rr); g.lineTo(sx - 0.4, sy + rr); g.stroke();
        }
        g.fillStyle = 'rgba(24,20,28,1)'; g.beginPath(); g.arc(cx - 1.5, cy, 2.7 + cp, 0, TAU); g.fill();
        g.strokeStyle = 'rgba(24,20,28,1)'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(cx - 2.5, cy - 2.4); g.lineTo(cx - 4.6, cy - 6); g.moveTo(cx - 1, cy - 2.8); g.lineTo(cx - 1.8, cy - 6.6); g.stroke();
      } else if (stage === 2) { /* chrysalis: jade green with a gold crown, hanging from the leaf */
        var cr = (amt - 0.46) / 0.28, hang = 0.85 + 0.15 * smooth(cr * 2), sw = Math.sin(time * 1.6) * 0.04;
        g.save(); g.translate(sway * 0.8 + 4, -78); g.rotate(sw);
        g.strokeStyle = 'rgba(70,120,70,1)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 5 * hang); g.stroke();
        var cg = g.createLinearGradient(-5, 0, 5, 0); cg.addColorStop(0, 'rgba(120,200,140,1)'); cg.addColorStop(1, 'rgba(70,150,100,1)');
        g.fillStyle = cg; g.beginPath(); g.moveTo(0, 5 * hang); g.bezierCurveTo(-8, 8 * hang, -7, 22 * hang, 0, 26 * hang); g.bezierCurveTo(7, 22 * hang, 8, 8 * hang, 0, 5 * hang); g.fill();
        g.fillStyle = 'rgba(255,214,90,1)'; g.fillRect(-6.4, 8.4 * hang, 12.8, 1.5); for (var di = 0; di < 4; di++) { g.beginPath(); g.arc(-3 + di * 2, 10.8 * hang, 0.7, 0, TAU); g.fill(); }
        var tint = clamp((cr - 0.7) / 0.3, 0, 1); if (tint > 0) { g.globalAlpha = tint * 0.75; g.fillStyle = 'rgba(40,30,30,1)'; g.beginPath(); g.moveTo(0, 5 * hang); g.bezierCurveTo(-6, 9 * hang, -5, 21 * hang, 0, 25 * hang); g.bezierCurveTo(5, 21 * hang, 6, 9 * hang, 0, 5 * hang); g.fill(); g.strokeStyle = 'rgba(255,138,31,0.9)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-3, 12 * hang); g.lineTo(3, 12 * hang); g.moveTo(-3.4, 17 * hang); g.lineTo(3.4, 17 * hang); g.stroke(); g.globalAlpha = 1; }
        g.restore();
      }
      if (stage === 3) { /* the monarch opens its wings, dries them, then lifts away */
        var bf = (amt - 0.74) / 0.26, off = clamp((bf - 0.55) / 0.45, 0, 1), open = smooth(clamp(bf / 0.35, 0, 1)), flap = off > 0 ? Math.abs(Math.cos(time * 9)) : 0.55 + 0.45 * Math.abs(Math.cos(time * 2.2)) * (bf > 0.35 ? 1 : 0.3);
        var bx = sway * 0.8 + 15 + off * off * 70, by = -60 - off * 70 + Math.sin(off * 6) * 4 * off, wing = open * (0.35 + 0.65 * flap);
        g.save(); g.translate(bx, by); g.rotate(-0.25 * off);
        [-1, 1].forEach(function (sd) {
          g.save(); g.scale(sd * Math.max(0.12, wing), 1);
          g.fillStyle = rgba(OR, 1); g.beginPath(); g.moveTo(0, -1); g.bezierCurveTo(9, -16, 22, -14, 21, -3); g.bezierCurveTo(20, 4, 9, 3, 0, 0); g.fill();
          g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(10, 2, 17, 8, 12, 14); g.bezierCurveTo(7, 17, 2, 9, 0, 2); g.fill();
          g.strokeStyle = rgba(BK, 1); g.lineWidth = 1.1; g.beginPath(); g.moveTo(1, -1); g.lineTo(19, -9); g.moveTo(1, 0); g.lineTo(18, -1); g.moveTo(1, 1); g.lineTo(10, 12); g.stroke();
          g.beginPath(); g.moveTo(0, -1); g.bezierCurveTo(9, -16, 22, -14, 21, -3); g.bezierCurveTo(20, 4, 9, 3, 0, 0); g.stroke();
          g.fillStyle = 'rgba(255,255,255,0.95)'; for (var wi = 0; wi < 4; wi++) { g.beginPath(); g.arc(14 + wi * 1.6, -11 + wi * 2.6, 0.9, 0, TAU); g.fill(); }
          g.restore();
        });
        g.fillStyle = rgba(BK, 1); g.beginPath(); g.ellipse(0, 3, 1.6, 8, 0, 0, TAU); g.fill(); g.beginPath(); g.arc(0, -6, 2, 0, TAU); g.fill();
        g.restore();
      }
    } else if (shape === 'balloons') {
      var alt2 = amt * 600, cols = [fur, c2, c3, acc, mix(fur, c3, 0.5)];
      g.translate(0, -alt2);
      for (var bi = 0; bi < 6; bi++) {
        var bx = (bi - 2.5) * 11 + Math.sin(time * 1.3 + bi * 1.7) * 2.5, by = -98 - (bi % 3) * 10 + Math.sin(time * 1.8 + bi) * 2, col = cols[bi % cols.length];
        g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(0, -14); g.quadraticCurveTo(bx * 0.4, -50, bx, by + 12); g.stroke();
        var bg = g.createRadialGradient(bx - 3.5, by - 4, 1, bx, by, 13); bg.addColorStop(0, rgba(mix(col, [255, 255, 255], 0.55), 1)); bg.addColorStop(1, rgba(col, 1));
        g.fillStyle = bg; g.beginPath(); g.ellipse(bx, by, 10, 12.4, 0, 0, TAU); g.fill();
        g.fillStyle = rgba(shade(col, 0.8), 1); g.beginPath(); g.moveTo(bx - 2.2, by + 12); g.lineTo(bx + 2.2, by + 12); g.lineTo(bx, by + 15); g.closePath(); g.fill();
      }
      drawCarton(g, 22, 16, 0, time, '', null);
    } else if (shape === 'cup') {
      var fill = amt;
      g.fillStyle = tone([250, 246, 238], 1); g.beginPath(); g.moveTo(-22, -44); g.lineTo(22, -44); g.lineTo(16, 0); g.lineTo(-16, 0); g.closePath(); g.fill();
      g.fillStyle = rgba(c3, 1); g.fillRect(-20, -30, 40, 12);
      g.strokeStyle = 'rgba(250,246,238,1)'; g.lineWidth = 5; g.beginPath(); g.arc(24, -24, 11, -1.2, 1.2); g.stroke();
      g.fillStyle = tone(hex('#4a2c1a'), 1); g.beginPath(); g.ellipse(0, -44, 22, 4.6, 0, 0, TAU); g.fill();
      g.fillStyle = 'rgba(230,196,150,0.9)'; g.beginPath(); g.ellipse(0, -44, 16, 3, 0, 0, TAU); g.fill();
      for (var sv = 0; sv < 3; sv++) { var sT = (time * 0.5 + sv * 0.33) % 1; g.strokeStyle = 'rgba(255,255,255,' + (0.5 * (1 - sT)) + ')'; g.lineWidth = 2; g.beginPath(); g.moveTo(-8 + sv * 8, -48); g.quadraticCurveTo(-12 + sv * 8 + Math.sin(time * 2 + sv) * 4, -62 - sT * 12, -8 + sv * 8, -74 - sT * 18); g.stroke(); }
    } else if (shape === 'snowman') {
      var melt = amt;
      g.fillStyle = tone([246, 248, 255], 1); g.beginPath(); g.arc(0, -17, 18 * (1 - melt * 0.2), 0, TAU); g.fill(); g.beginPath(); g.arc(0, -46, 13.5, 0, TAU); g.fill(); g.beginPath(); g.arc(0, -68, 10, 0, TAU); g.fill();
      g.fillStyle = rgba(c3, 1); g.fillRect(-9, -63, 18, 3); g.fillRect(-9, -64, 5, 13); g.fillStyle = 'rgba(30,30,40,1)'; g.fillRect(-8, -84, 16, 3.4); g.fillRect(-5, -94, 10, 11);
      g.fillStyle = 'rgba(30,30,40,1)'; g.beginPath(); g.arc(-3, -70, 1.1, 0, TAU); g.arc(3, -70, 1.1, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,140,40,1)'; g.beginPath(); g.moveTo(0, -68); g.lineTo(8, -66.6); g.lineTo(0, -65.6); g.closePath(); g.fill();
    } else if (shape === 'piggy') {
      g.translate(shake, 0);
      g.fillStyle = tone([250, 170, 190], 1); g.beginPath(); g.ellipse(0, -20, 26, 19, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(25, -22, 9, 8, 0, 0, TAU); g.fill();
      g.fillStyle = tone([240, 140, 165], 1); g.beginPath(); g.ellipse(31, -21, 4.4, 5.6, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(120,50,70,1)'; g.beginPath(); g.arc(30, -21, 0.9, 0, TAU); g.arc(32.4, -21, 0.9, 0, TAU); g.fill();
      g.fillStyle = tone([250, 170, 190], 1); g.beginPath(); g.moveTo(14, -36); g.lineTo(20, -46); g.lineTo(24, -34); g.closePath(); g.fill(); g.fillRect(-16, -4, 7, 6); g.fillRect(8, -4, 7, 6);
      g.fillStyle = 'rgba(30,20,28,1)'; g.beginPath(); g.arc(23, -26, 1.5, 0, TAU); g.fill(); g.fillStyle = 'rgba(80,40,56,1)'; g.fillRect(-6, -38, 12, 2.6);
      g.strokeStyle = tone([250, 170, 190], 0.9); g.lineWidth = 2.6; g.beginPath(); g.arc(-27, -24, 6, 1.4, 5.0); g.stroke();
      if (amt > 0.01) for (var cn = 0; cn < 3; cn++) { var ct = (time * 1.1 + cn * 0.33) % 1; g.fillStyle = 'rgba(255,214,90,' + (1 - ct) + ')'; g.beginPath(); g.ellipse(-2, -42 - ct * 24 * amt, 5, 5 * Math.abs(Math.cos(ct * 10)), 0, 0, TAU); g.fill(); }
    } else if (shape === 'plane') {
      var al = amt * 90, bank = Math.sin(time * 1.4 + seed) * 0.12;
      g.translate(0, -al - 14); g.rotate(bank - 0.12);
      g.fillStyle = tone([250, 250, 255], 1); g.beginPath(); g.moveTo(-26, -4); g.lineTo(30, -8); g.lineTo(-14, 6); g.closePath(); g.fill();
      g.fillStyle = tone([210, 218, 235], 1); g.beginPath(); g.moveTo(-26, -4); g.lineTo(-6, 2); g.lineTo(-14, 6); g.closePath(); g.fill();
      g.fillStyle = rgba(c3, 0.9); g.beginPath(); g.moveTo(-26, -4); g.lineTo(-30, -12); g.lineTo(-12, -2); g.closePath(); g.fill();
    }
    g.restore();
  }

  /* ---------- hooks: extent, anchor, dispatch -------------------------------------------- */
  var _draw = K.drawActor, _ext = K.extent, _anc = K.anchor;
  K.drawActor = function (g, c) {
    var kind = c.A.kind;
    if (kind === 'animal') { if (c.A.look.species === 'bear') drawBear(g, c); else drawQuad(g, c); }
    else if (kind === 'prop') drawProp(g, c);
    else _draw(g, c);
  };
  K.extent = function (A) {
    var s = A.look.scale;
    if (A.kind === 'animal') { var sp = A.look.species; return sp === 'bear' ? [28 * s, 108 * s] : [34 * s, 46 * s]; }
    if (A.kind === 'prop') { var e = PEXT[A.look.shape] || [20, 40]; return [e[0] * s, e[1] * s]; }
    return _ext(A);
  };
  K.anchor = function (c) {
    var A = c.A, L = c.L, st = c.st, s = A.look.scale, k = L.k * s, f = st.f;
    if (A.kind === 'animal') {
      var bear = A.look.species === 'bear', h = bear ? 54 : 22;
      return { x: st.x + f * (bear ? 18 : 30) * k, y: L.fy - (bear ? 70 : 24) * k, cx: st.x, cy: L.fy - h * k, hx: st.x, hy: L.fy - (bear ? 90 : 30) * k };
    }
    if (A.kind === 'prop') {
      var e = PEXT[A.look.shape] || [20, 40], alt = (A.look.shape === 'rocket' ? st.y * 520 : A.look.shape === 'balloons' ? st.y * 600 : 0);
      return { x: st.x, y: L.fy - (e[1] * 0.8 + alt) * k, cx: st.x, cy: L.fy - (e[1] * 0.5 + alt) * k, hx: st.x, hy: L.fy - (e[1] + alt) * k };
    }
    return _anc(c);
  };

  /* ---------- extra poses (blended per keyframe like the built-in ones) -------------------- */
  var _pose = K.pose, EXTRA = { wave: { wave: 1 }, open: { open: 1 }, hug: { hug: 1 }, sit: { sit: 1 }, pounce: { pounce: 1, run: 0.4 }, chop: { swing: 1, aim: 0.25 } };
  var EXTRA_KEYS = ['wave', 'open', 'hug', 'sit', 'pounce'];
  K.pose = function (name) {
    var o = _pose(name), src = EXTRA[name] || {}, i;
    for (i = 0; i < EXTRA_KEYS.length; i++) o[EXTRA_KEYS[i]] = src[EXTRA_KEYS[i]] || 0;
    if (src.swing != null) { o.swing = src.swing; o.aim = src.aim || 0; }
    if (src.run != null && name === 'pounce') o.run = src.run;
    return o;
  };

  /* ---------- thrown boxes and products (projectile styles "box" and "product") ------------- */
  var EMOJI = ['🥤', '🍫', '🥪', '☕', '🍎', '🧃', '🥐', '🍿'];
  K.thrown = function (g, e, h, u, k, time, ang) {
    var B = FUSE.Brand || {}, cols = [[196, 150, 96], [230, 90, 80], [90, 160, 230], [240, 200, 80]];
    g.save(); g.translate(h.x, h.y); g.rotate(u * 9 * (e.from && e.from.x != null ? 1 : 1) + 0.2);
    if (e.style === 'box') {
      var s = k * 0.95; g.scale(s, s); drawCarton(g, 28, 21, clamp((u - 0.55) * 2.2, 0, 1) * 0.2, time, '', null);
    } else {
      var pr = (B.products && B.products.length) ? B.products[Math.floor(hash(e.at * 91) * B.products.length)] : null;
      g.font = (20 * k) + 'px "Apple Color Emoji","Segoe UI Emoji",system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(pr && pr.emoji ? pr.emoji : EMOJI[Math.floor(hash(e.at * 91) * EMOJI.length)], 0, 0);
    }
    g.restore();
    add(g, function () { glow(g, h.x, h.y, 14 * k, [255, 236, 190], 0.28); });
  };
})(window);
