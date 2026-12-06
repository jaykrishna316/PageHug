// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-a4f00553
/* =========================================================================
   story-kit-actors.js — the cast for the Story Kit: human, giant, dragon, spirit.

   Everything is drawn in "units" (a human is 100 units tall, feet at 0,0, facing +x)
   and scaled by L.k * look.scale. Poses are parameter vectors (see POSES) that the
   kit blends between keyframes, so any actor can go from walking to aiming to
   falling just by changing `do` in its track. Rim light, breathing, cloth in the
   wind and a soft glow come for free.
   ========================================================================= */
(function (global) {
  'use strict';
  var FUSE = global.FUSE, K = FUSE.StoryKit = FUSE.StoryKit || {};
  var X = FUSE.Story.util, clamp = X.clamp, lerp = X.lerp, smooth = X.smooth, hash = X.hash, noise = X.noise, mix = X.mix, rgba = X.rgba;
  var TAU = Math.PI * 2;

  function hex(c) {
    if (!c) return null;
    if (c.length === 4) return [parseInt(c[1] + c[1], 16), parseInt(c[2] + c[2], 16), parseInt(c[3] + c[3], 16)];
    return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  }
  function shade(c, f) { return [clamp(c[0] * f, 0, 255), clamp(c[1] * f, 0, 255), clamp(c[2] * f, 0, 255)]; }
  function glow(g, x, y, r, c, a) {
    if (a <= 0.003 || r <= 0.2) return;
    var gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, rgba(c, a)); gr.addColorStop(0.45, rgba(c, a * 0.4)); gr.addColorStop(1, rgba(c, 0));
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function add(g, fn) { g.save(); g.globalCompositeOperation = 'lighter'; fn(); g.restore(); }
  function ik(x0, y0, x1, y1, l1, l2, dir) {
    var dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 0.0001;
    var dd = Math.max(0.001, Math.min(d, l1 + l2 - 0.01));
    var a = (l1 * l1 - l2 * l2 + dd * dd) / (2 * dd), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    var ux = dx / d, uy = dy / d;
    return [x0 + ux * a - uy * h * dir, y0 + uy * a + ux * h * dir];
  }
  function limb(g, pts, w, col, rim, rimA) {
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = rgba(col, 1); g.lineWidth = w;
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.stroke();
    if (rim) {
      g.strokeStyle = rgba(rim, rimA == null ? 0.5 : rimA); g.lineWidth = Math.max(0.6, w * 0.2);
      g.beginPath(); g.moveTo(pts[0][0] + w * 0.28, pts[0][1] - w * 0.1);
      for (var j = 1; j < pts.length; j++) g.lineTo(pts[j][0] + w * 0.28, pts[j][1] - w * 0.1);
      g.stroke();
    }
  }

  /* ---------- poses: parameter vectors the kit blends between keyframes -------- */
  var ZERO = { vis: 1, run: 0, aim: 0, draw: 0, swing: 0, raise: 0, kneel: 0, fall: 0, hurt: 0, roar: 0, joy: 0, burn: 0, glow: 0 };
  var POSES = {
    hidden: { vis: 0 }, idle: {}, walk: {}, run: { run: 1 },
    aim: { aim: 1 }, draw: { aim: 1, draw: 1 }, attack: { swing: 1, aim: 0.25 }, cast: { raise: 1, glow: 1 },
    hurt: { hurt: 1 }, kneel: { kneel: 1 }, fall: { fall: 1, kneel: 0.3 }, dissolve: { fall: 1, kneel: 0.3, burn: 1 },
    celebrate: { joy: 1 }, roar: { roar: 1 }
  };
  function pose(name) {
    var o = {}, src = POSES[name] || {}, k;
    for (k in ZERO) o[k] = src[k] != null ? src[k] : ZERO[k];
    return o;
  }

  /* how much room each kind needs: [half width, height] in units (for shadows, burn, framing) */
  function extent(A) {
    var s = A.look.scale;
    if (A.kind === 'dragon') return [98 * s, 112 * s];
    if (A.kind === 'spirit') return [14 * s, 40 * s];
    return [(A.look.arms > 2 ? 42 : 20) * s, (A.look.heads > 1 ? 140 : 104) * s];
  }

  /* world-space anchors computed analytically (so events work even when an actor is hidden) */
  function anchor(c) {
    var L = c.L, A = c.A, st = c.st, s = A.look.scale, k = L.k * s, f = st.f;
    if (A.kind === 'dragon') { var alt = (36 + st.y * 60) * (1 - st.P.fall); return { x: st.x + f * 70 * k, y: L.fy - (alt + 8) * L.k * s * 1.25, cx: st.x, cy: L.fy - (alt + 8) * L.k * s * 1.25, hx: st.x + f * 50 * k, hy: L.fy - (alt + 16) * L.k * s * 1.25 }; }
    if (A.kind === 'spirit') { var al = (30 + st.y * 70) * L.k * s; return { x: st.x + f * 8 * k, y: L.fy - al, cx: st.x, cy: L.fy - al, hx: st.x, hy: L.fy - al }; }
    var fall = st.P.fall, ky = st.P.kneel * 18;
    return { x: st.x + f * 24 * k * (1 - fall), y: L.fy - (68 - ky - fall * 40) * k, cx: st.x - f * fall * 20 * k, cy: L.fy - (62 - ky - fall * 44) * k, hx: st.x, hy: L.fy - (90 - ky - fall * 60) * k };
  }

  /* ---------- held items --------------------------------------------------------- */
  function drawHeld(g, kind, hand, ang, o) {
    var ca = Math.cos(ang), sa = Math.sin(ang), acc = o.acc, steel = [196, 202, 214], wood = [150, 100, 52], time = o.time;
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    function tip(len) { return [hand[0] + ca * len, hand[1] + sa * len]; }
    if (kind === 'sword') {
      var t = tip(40), g0 = [hand[0] - ca * 2, hand[1] - sa * 2];
      g.strokeStyle = rgba(steel, 1); g.lineWidth = 3.2; g.beginPath(); g.moveTo(hand[0] + ca * 4, hand[1] + sa * 4); g.lineTo(t[0], t[1]); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(hand[0] + ca * 6, hand[1] + sa * 6 - 0.8); g.lineTo(t[0], t[1] - 0.8); g.stroke();
      g.strokeStyle = rgba(acc, 1); g.lineWidth = 2.4; g.beginPath(); g.moveTo(hand[0] + ca * 4 - sa * 5, hand[1] + sa * 4 + ca * 5); g.lineTo(hand[0] + ca * 4 + sa * 5, hand[1] + sa * 4 - ca * 5); g.stroke();
      g.strokeStyle = rgba(wood, 1); g.lineWidth = 2.6; g.beginPath(); g.moveTo(g0[0], g0[1]); g.lineTo(hand[0] + ca * 4, hand[1] + sa * 4); g.stroke();
    } else if (kind === 'staff') {
      var a = [hand[0] - ca * 28, hand[1] - sa * 28], b = tip(40);
      g.strokeStyle = rgba(wood, 1); g.lineWidth = 2.8; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
      g.fillStyle = rgba(acc, 1); g.beginPath(); g.arc(b[0], b[1], 2.8, 0, TAU); g.fill();
      add(g, function () { glow(g, b[0], b[1], 9, acc, 0.35); });
    } else if (kind === 'spear') {
      var s0 = [hand[0] - ca * 26, hand[1] - sa * 26], s1 = tip(46);
      g.strokeStyle = rgba(wood, 1); g.lineWidth = 2.4; g.beginPath(); g.moveTo(s0[0], s0[1]); g.lineTo(s1[0], s1[1]); g.stroke();
      g.fillStyle = rgba(steel, 1); g.beginPath(); g.moveTo(s1[0] + ca * 9, s1[1] + sa * 9); g.lineTo(s1[0] - sa * 3.2, s1[1] + ca * 3.2); g.lineTo(s1[0] + sa * 3.2, s1[1] - ca * 3.2); g.closePath(); g.fill();
      g.strokeStyle = rgba(acc, 1); g.lineWidth = 1.6; g.beginPath(); g.moveTo(s1[0] - sa * 3, s1[1] + ca * 3); g.lineTo(s1[0] + sa * 3, s1[1] - ca * 3); g.stroke();
    } else if (kind === 'mace') {
      var m0 = [hand[0] - ca * 4, hand[1] - sa * 4], m1 = tip(30);
      g.strokeStyle = rgba(wood, 1); g.lineWidth = 3; g.beginPath(); g.moveTo(m0[0], m0[1]); g.lineTo(m1[0], m1[1]); g.stroke();
      g.fillStyle = rgba(shade(steel, 0.7), 1); g.beginPath(); g.arc(m1[0] + ca * 5, m1[1] + sa * 5, 7, 0, TAU); g.fill();
      g.strokeStyle = rgba(acc, 0.9); g.lineWidth = 1.2; g.beginPath(); g.arc(m1[0] + ca * 5, m1[1] + sa * 5, 7, 0, TAU); g.stroke();
      for (var q = 0; q < 6; q++) { var qa = ang + q * 1.047; g.beginPath(); g.moveTo(m1[0] + ca * 5 + Math.cos(qa) * 7, m1[1] + sa * 5 + Math.sin(qa) * 7); g.lineTo(m1[0] + ca * 5 + Math.cos(qa) * 11, m1[1] + sa * 5 + Math.sin(qa) * 11); g.stroke(); }
    } else if (kind === 'torch') {
      var t0 = [hand[0] - ca * 3, hand[1] - sa * 3], t1 = tip(20);
      g.strokeStyle = rgba(wood, 1); g.lineWidth = 2.6; g.beginPath(); g.moveTo(t0[0], t0[1]); g.lineTo(t1[0], t1[1]); g.stroke();
      flame(g, t1[0], t1[1], 11, time, o.seed, 1);
    } else if (kind === 'lamp') {
      g.fillStyle = rgba(acc, 1); g.beginPath(); g.moveTo(hand[0] - 5, hand[1] - 1); g.quadraticCurveTo(hand[0], hand[1] + 5, hand[0] + 5, hand[1] - 1); g.closePath(); g.fill();
      flame(g, hand[0] + 0.5, hand[1] - 2, 8, time, o.seed, 0.9);
    } else if (kind === 'chakra') {
      var cx = hand[0] + ca * 3, cy = hand[1] + sa * 3 - 6, sp = time * 14;
      add(g, function () { glow(g, cx, cy, 20, acc, 0.35); });
      g.save(); g.translate(cx, cy); g.scale(1, 0.34 + 0.66 * Math.abs(Math.cos(time * 3)));
      g.strokeStyle = rgba(mix(acc, [255, 255, 255], 0.3), 1); g.lineWidth = 2;
      g.beginPath(); g.arc(0, 0, 9, 0, TAU); g.stroke();
      for (var z = 0; z < 8; z++) { var za = sp + z * TAU / 8; g.beginPath(); g.moveTo(Math.cos(za) * 9, Math.sin(za) * 9); g.lineTo(Math.cos(za + 0.2) * 14, Math.sin(za + 0.2) * 14); g.lineTo(Math.cos(za + 0.5) * 9, Math.sin(za + 0.5) * 9); g.fillStyle = rgba(acc, 1); g.fill(); }
      g.restore();
    } else if (kind === 'shield') {
      g.fillStyle = rgba(shade(acc, 0.55), 1); g.beginPath(); g.arc(hand[0] + 4, hand[1] - 2, 12, 0, TAU); g.fill();
      g.strokeStyle = rgba(acc, 1); g.lineWidth = 1.8; g.beginPath(); g.arc(hand[0] + 4, hand[1] - 2, 12, 0, TAU); g.stroke();
      g.fillStyle = rgba(acc, 0.9); g.beginPath(); g.arc(hand[0] + 4, hand[1] - 2, 3.4, 0, TAU); g.fill();
    }
    g.restore();
  }
  function flame(g, x, y, h, time, seed, a) {
    var fh = h * (0.8 + 0.3 * noise(time * 8 + seed)), lean = Math.sin(time * 9 + seed) * h * 0.12;
    var cols = [[200, 40, 20], [255, 130, 40], [255, 224, 140]];
    for (var l = 0; l < 3; l++) {
      var sc = 1 - l * 0.3;
      g.fillStyle = rgba(cols[l], 0.95 * a);
      g.beginPath(); g.moveTo(x - h * 0.2 * sc, y);
      g.quadraticCurveTo(x - h * 0.24 * sc, y - fh * 0.5 * sc, x + lean, y - fh * sc);
      g.quadraticCurveTo(x + h * 0.24 * sc, y - fh * 0.5 * sc, x + h * 0.2 * sc, y); g.closePath(); g.fill();
    }
    add(g, function () { glow(g, x, y - h * 0.4, h * 1.7, [255, 150, 60], 0.32 * a); });
  }

  /* ---------- heads and headgear --------------------------------------------------- */
  function headgear(g, kind, hx, hy, r, col, o) {
    var acc = o.acc;
    if (kind === 'crown') {
      g.fillStyle = rgba(acc, 1); g.beginPath();
      g.moveTo(hx - r * 0.95, hy - r * 0.55); g.lineTo(hx - r * 1.0, hy - r * 1.55); g.lineTo(hx - r * 0.55, hy - r * 1.05); g.lineTo(hx - r * 0.2, hy - r * 1.8);
      g.lineTo(hx + r * 0.2, hy - r * 1.05); g.lineTo(hx + r * 0.6, hy - r * 1.7); g.lineTo(hx + r * 0.95, hy - r * 0.55); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(255,240,190,0.7)'; g.lineWidth = 0.7; g.stroke();
      g.fillStyle = 'rgba(210,40,60,1)'; g.beginPath(); g.arc(hx, hy - r * 0.85, r * 0.16, 0, TAU); g.fill();
    } else if (kind === 'turban') {
      g.fillStyle = rgba(acc, 1); g.beginPath(); g.ellipse(hx - 0.5, hy - r * 0.55, r * 1.12, r * 0.85, -0.1, 0, TAU); g.fill();
      g.strokeStyle = rgba(shade(acc, 0.65), 1); g.lineWidth = 0.9;
      g.beginPath(); g.arc(hx - 0.5, hy - r * 0.55, r * 0.75, 3.6, 5.6); g.stroke(); g.beginPath(); g.arc(hx - 0.5, hy - r * 0.5, r * 0.45, 3.4, 5.8); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.ellipse(hx + r * 0.3, hy - r * 0.9, r * 0.4, r * 0.2, -0.3, 0, TAU); g.fill();
    } else if (kind === 'hoodBack') {
      var hb = shade(o.cloth, 0.7);
      g.fillStyle = rgba(hb, 1); g.beginPath(); g.moveTo(hx - r * 1.2, hy + r * 1.35); g.quadraticCurveTo(hx - r * 1.7, hy - r * 1.2, hx + r * 0.1, hy - r * 1.7); g.quadraticCurveTo(hx + r * 1.4, hy - r * 1.3, hx + r * 1.1, hy + r * 0.2); g.lineTo(hx - r * 0.2, hy + r * 0.8); g.closePath(); g.fill();
    } else if (kind === 'hoodFront') {
      var hc = o.cloth;
      g.fillStyle = rgba(hc, 1); g.beginPath(); g.moveTo(hx - r * 1.15, hy + r * 0.5); g.quadraticCurveTo(hx - r * 1.3, hy - r * 1.2, hx + r * 0.1, hy - r * 1.45); g.quadraticCurveTo(hx + r * 1.2, hy - r * 1.2, hx + r * 1.0, hy - r * 0.25); g.quadraticCurveTo(hx + r * 0.3, hy - r * 0.8, hx - r * 0.45, hy - r * 0.3); g.quadraticCurveTo(hx - r * 0.9, hy + r * 0.1, hx - r * 1.15, hy + r * 0.5); g.closePath(); g.fill();
      g.strokeStyle = rgba(o.acc, 0.7); g.lineWidth = 0.8; g.beginPath(); g.moveTo(hx + r * 1.0, hy - r * 0.25); g.quadraticCurveTo(hx + r * 0.3, hy - r * 0.8, hx - r * 0.45, hy - r * 0.3); g.stroke();
    } else if (kind === 'helmet') {
      var st = [170, 176, 190];
      g.fillStyle = rgba(st, 1); g.beginPath(); g.arc(hx, hy - r * 0.15, r * 1.12, Math.PI, 0); g.lineTo(hx + r * 1.12, hy + r * 0.1); g.lineTo(hx - r * 1.12, hy + r * 0.1); g.closePath(); g.fill();
      g.fillStyle = rgba(acc, 1); g.fillRect(hx - r * 0.12, hy - r * 1.32, r * 0.24, r * 1.0);
      g.fillStyle = rgba(shade(st, 0.7), 1); g.fillRect(hx + r * 0.3, hy - r * 0.1, r * 0.22, r * 0.9);
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.arc(hx - r * 0.3, hy - r * 0.6, r * 0.4, 3.4, 5); g.fill();
    } else if (kind === 'horns') {
      var hc2 = mix(col, [236, 226, 206], 0.4);
      g.strokeStyle = rgba(hc2, 1); g.lineWidth = r * 0.34; g.lineCap = 'round';
      g.beginPath(); g.moveTo(hx - r * 0.55, hy - r * 0.75); g.quadraticCurveTo(hx - r * 1.5, hy - r * 1.2, hx - r * 1.0, hy - r * 2.1); g.stroke();
      g.beginPath(); g.moveTo(hx + r * 0.55, hy - r * 0.75); g.quadraticCurveTo(hx + r * 1.5, hy - r * 1.2, hx + r * 1.15, hy - r * 2.1); g.stroke();
    }
  }
  function drawHead(g, hx, hy, r, o) {
    var skin = o.skin, look = o.look;
    var gr = g.createRadialGradient(hx + r * 0.3, hy - r * 0.3, r * 0.1, hx, hy, r * 1.1);
    gr.addColorStop(0, rgba(shade(skin, 1.18), 1)); gr.addColorStop(1, rgba(shade(skin, 0.82), 1));
    /* hair behind the head */
    var hairC = look.hairColor ? hex(look.hairColor) : mix(skin, [12, 8, 10], 0.82);
    if (look.headgear === 'hood') headgear(g, 'hoodBack', hx, hy, r, skin, { acc: o.acc, cloth: o.cloth });
    if (look.hair === 'long') {
      g.fillStyle = rgba(hairC, 1); g.beginPath();
      var fl = Math.sin(o.time * 2.4 + o.seed) * 3 + o.wind * 4;
      g.moveTo(hx + r * 0.2, hy - r * 0.9); g.quadraticCurveTo(hx - r * 1.5, hy - r * 0.6, hx - r * 1.3 - fl, hy + r * 2.6); g.quadraticCurveTo(hx - r * 0.5, hy + r * 1.2, hx + r * 0.3, hy + r * 0.6); g.closePath(); g.fill();
    }
    g.fillStyle = gr; g.beginPath(); g.arc(hx, hy, r, 0, TAU); g.fill();
    if (look.hair === 'bun') { g.fillStyle = rgba(hairC, 1); g.beginPath(); g.arc(hx - r * 0.2, hy - r * 1.05, r * 0.52, 0, TAU); g.fill(); g.beginPath(); g.arc(hx, hy - r * 0.3, r * 1.0, Math.PI * 1.05, Math.PI * 1.95); g.fill(); }
    if (look.hair === 'long') { g.fillStyle = rgba(hairC, 1); g.beginPath(); g.arc(hx - r * 0.1, hy - r * 0.2, r * 1.03, Math.PI * 1.0, Math.PI * 1.95); g.fill(); }
    if (look.hair === 'short') { g.fillStyle = rgba(hairC, 1); g.beginPath(); g.arc(hx - r * 0.12, hy - r * 0.18, r * 1.04, Math.PI * 1.02, Math.PI * 1.88); g.quadraticCurveTo(hx + r * 0.3, hy - r * 0.78, hx - r * 1.0, hy - r * 0.35); g.closePath(); g.fill(); }
    /* face: eye + brow, nose bump on the facing side */
    g.fillStyle = 'rgba(20,10,10,0.85)'; g.beginPath(); g.arc(hx + r * 0.42, hy - r * 0.05, r * 0.11, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(20,10,10,0.6)'; g.lineWidth = Math.max(0.5, r * 0.07); g.beginPath(); g.moveTo(hx + r * 0.22, hy - r * 0.25); g.lineTo(hx + r * 0.62, hy - r * 0.2 - o.roar * 0.15 * r); g.stroke();
    if (o.glowEye) {
      add(g, function () { glow(g, hx + r * 0.42, hy - r * 0.05, r * 0.9, o.glowEye, 0.7 * o.glowAmt); });
      g.fillStyle = rgba(mix(o.glowEye, [255, 255, 255], 0.5), 1); g.beginPath(); g.arc(hx + r * 0.42, hy - r * 0.05, r * 0.15, 0, TAU); g.fill();
    }
    if (o.roar > 0.05) { g.fillStyle = 'rgba(40,6,10,0.9)'; g.beginPath(); g.ellipse(hx + r * 0.42, hy + r * 0.5, r * 0.32, r * 0.1 + r * 0.32 * o.roar, 0, 0, TAU); g.fill(); }
    /* rim light on the lit side of the face */
    g.strokeStyle = rgba(o.rim, o.rimA); g.lineWidth = Math.max(0.6, r * 0.12); g.beginPath(); g.arc(hx, hy, r * 0.94, -1.0, 0.7); g.stroke();
    if (look.headgear === 'hood') headgear(g, 'hoodFront', hx, hy, r, skin, { acc: o.acc, cloth: o.cloth });
    else headgear(g, look.headgear, hx, hy, r, skin, { acc: o.acc, cloth: o.cloth });
  }

  /* heads laid out in a pyramid: rows of 4, 3, 2, 1 filled from the bottom */
  function pyramid(n) {
    var caps = [4, 3, 2, 1], rows = [], left = n;
    for (var i = 0; i < caps.length && left > 0; i++) { var c = Math.min(caps[i], left); rows.push(c); left -= c; }
    return rows;
  }

  /* ======================================================================
     HUMAN / GIANT
     ====================================================================== */
  function drawHuman(g, c) {
    var L = c.L, A = c.A, st = c.st, P = st.P, look = A.look, S = c.S, time = S.time, sky = c.sky;
    var sc = look.scale, k = L.k * sc, d = st.f;
    var b = (look.build === 'slim' ? 0.86 : look.build === 'strong' ? 1.2 : 1) * (A.kind === 'giant' ? 1.1 : 1);
    var skin = hex(look.skin), cloth = hex(look.cloth), top = hex(look.top), acc = hex(look.accent), capeC = hex(look.cape), glowC = hex(look.glow);
    var rim = sky.light, rimA = 0.28 + 0.4 * (1 - sky.amb * 0.45);
    var wind = c.wind;
    var mv = st.mv, ph = st.ph, run = P.run;
    var aim = P.aim, draw = P.draw, swing = P.swing, raise = P.raise, roar = P.roar, joy = P.joy, kneel = P.kneel, hurt = P.hurt;
    var seed = A.seed;

    g.save();
    g.translate(st.x, L.fy); g.scale(d * k, k);
    var br = Math.sin(time * 1.7 + seed) * (1 - mv);
    g.scale(1 - 0.004 * br, 1 + 0.010 * br);
    if (P.fall > 0.001) { g.translate(10, 0); g.rotate(-P.fall * 1.45); g.translate(-10, 0); g.translate(0, P.fall * 3.5); }

    var stride = lerp(10, 15, run), bob = Math.abs(Math.sin(ph)) * 2.2 * mv * (1 + run);
    var hipY = -46 + kneel * 20 - bob + hurt * 3, hipX = -1 - hurt * 3 - aim * 1.5 - swing * 1;
    var lean = 0.5 * mv + 3.5 * run * mv + 3.2 * aim + 2.4 * swing - 5 * hurt - 1.6 * roar - 1 * raise + 3 * kneel - joy * 1.5;
    var sh = [hipX + lean + 1, hipY - 28];
    var head = [sh[0] + lean * 0.25 - hurt * 2, sh[1] - 13.6];
    var aa = clamp(st.aimAng, -0.65, 0.65);

    /* ground-anchored glow for casters */
    var auraC = glowC || acc;
    add(g, function () {
      glow(g, sh[0], sh[1] + 6, 46 + P.glow * 26, auraC, 0.10 + 0.30 * P.glow * (0.85 + 0.15 * Math.sin(time * 5)));
    });

    /* cape (behind everything) */
    if (capeC) {
      var cw = 0.5 + wind * 1.1 + mv * 0.9 + roar * 1.0 + hurt * 0.8;
      g.beginPath(); g.moveTo(sh[0] - 3, sh[1] + 1);
      for (var i = 0; i <= 8; i++) { var u = i / 8; g.lineTo(sh[0] - 4 - u * (14 + 12 * cw) - Math.sin(time * 4.6 - u * 5 + seed) * u * 4 * cw, sh[1] + 2 + u * 62 * (1 - mv * 0.2) - u * u * 6 * cw + Math.sin(time * 3 - u * 3) * u * 2); }
      g.lineTo(sh[0] + 2, hipY + 8); g.lineTo(sh[0] + 1, sh[1] + 4); g.closePath();
      var cgr = g.createLinearGradient(0, sh[1], 0, hipY + 22);
      cgr.addColorStop(0, rgba(capeC, 1)); cgr.addColorStop(1, rgba(shade(capeC, 0.55), 1));
      g.fillStyle = cgr; g.fill();
      g.strokeStyle = rgba(acc, 0.6); g.lineWidth = 0.9; g.stroke();
    }

    /* extra arms for multi-armed giants */
    if (A.kind === 'giant' && look.arms > 2) {
      var pairs = Math.floor((look.arms - 2) / 2), wps = ['sword', 'mace', 'spear', 'none', 'sword', 'none', 'mace', 'spear', 'none'];
      for (var side = -1; side <= 1; side += 2) for (var j = 0; j < pairs; j++) {
        var base = -62 + (j + 0.5) * (104 / pairs), rise = roar * 26 + swing * 10 * (j % 2);
        var th = (base - rise * (j < pairs / 2 ? 1 : 0.5)) * Math.PI / 180 + Math.sin(time * 1.1 + j * 0.9 + side) * 0.05;
        var sx = sh[0] + side * 7, sy = sh[1] + 3;
        var ex = sx + side * Math.cos(th) * 27, ey = sy + Math.sin(th) * 24;
        var mid = [sx + side * Math.cos(th) * 13 + side * 1, sy + Math.sin(th) * 11 + 5];
        limb(g, [[sx, sy], mid, [ex, ey]], 4.2 * b, shade(skin, 0.78), rim, rimA * 0.5);
        if (wps[j % wps.length] !== 'none') g.save(); g.translate(ex, ey); g.scale(0.78, 0.78); drawHeld(g, wps[j % wps.length], [0, 0], side > 0 ? th - 0.4 * (j % 3 - 1) : Math.PI - th + 0.4 * (j % 3 - 1), { acc: acc, time: time, seed: seed + j }); g.restore();
      }
    }

    /* legs */
    function foot(front) {
      var s = front ? 1 : -1;
      var stance = [s * (4.5 + aim * 5 + hurt * 3 + swing * 3 + roar * 3), 0];
      var wk = [Math.sin(ph + (front ? 0 : Math.PI)) * stride, -Math.max(0, Math.cos(ph + (front ? 0 : Math.PI))) * lerp(5, 9, run)];
      var f = [lerp(stance[0], wk[0], mv), lerp(stance[1], wk[1], mv)];
      if (kneel > 0.01) { if (!front) f = [lerp(f[0], -13, kneel), lerp(f[1], -1.5, kneel)]; else f = [lerp(f[0], 9, kneel), f[1]]; }
      return f;
    }
    var legW = 7.2 * b, footB = foot(false), footF = foot(true);
    var hipB = [hipX - 1.8, hipY], hipF = [hipX + 1.8, hipY];
    var kB = ik(hipB[0], hipB[1], footB[0], footB[1], 23, 23, -1), kF = ik(hipF[0], hipF[1], footF[0], footF[1], 23, 23, -1);
    function leg(hp, kn, ft, dark) {
      var cc = dark ? shade(cloth, 0.72) : cloth, sk = dark ? shade(skin, 0.74) : skin;
      limb(g, [hp, kn], legW, cc, null);
      limb(g, [kn, ft], legW * 0.82, sk, dark ? null : rim, rimA * 0.8);
      g.fillStyle = rgba(shade(sk, 0.55), 1); g.beginPath(); g.ellipse(ft[0] + 2.2, ft[1] - 0.6, 5, 2.2, 0, 0, TAU); g.fill();
    }
    leg(hipB, kB, footB, true);

    /* back arm + back held item (shield rides on the back arm) */
    function handTargets() {
      var fb = [sh[0] + 5 + Math.sin(time * 1.3 + seed) * 0.8, sh[1] + 21 + br * 0.4], bb = [sh[0] - 4, sh[1] + 21 + br * 0.4];
      fb[0] += mv * -Math.sin(ph) * 9; fb[1] -= mv * Math.abs(Math.cos(ph)) * 2;
      bb[0] += mv * Math.sin(ph) * 9; bb[1] -= mv * Math.abs(Math.cos(ph)) * 2;
      var f = fb.slice(), bk = bb.slice();
      function dlt(w, tf, tb) { if (w <= 0.001) return; if (tf) { f[0] += (tf[0] - fb[0]) * w; f[1] += (tf[1] - fb[1]) * w; } if (tb) { bk[0] += (tb[0] - bb[0]) * w; bk[1] += (tb[1] - bb[1]) * w; } }
      dlt(aim, [sh[0] + Math.cos(aa) * 26, sh[1] + 3 + Math.sin(aa) * 26], look.held === 'bow' ? [sh[0] + 3, sh[1] + 1] : [sh[0] + 4, sh[1] + 13]);
      dlt(swing, [sh[0] + 22, sh[1] - 6], [sh[0] - 8, sh[1] + 14]);
      dlt(raise, [sh[0] + 9, sh[1] - 27], [sh[0] - 7, sh[1] - 26]);
      dlt(roar, [sh[0] + 25, sh[1] - 5], [sh[0] - 23, sh[1] - 9]);
      dlt(joy, [sh[0] + 13, sh[1] - 31], [sh[0] - 11, sh[1] - 31]);
      dlt(hurt, [sh[0] - 12, sh[1] + 6], [sh[0] - 18, sh[1] + 1]);
      dlt(kneel, [sh[0] + 9, sh[1] + 24], null);
      return { f: f, b: bk };
    }
    var H = handTargets(), armW = 5.4 * b;
    if (look.held === 'bow' && aim > 0.05) {
      /* string hand: from the grip (rest) to the cheek (full draw) */
      H.b = [lerp(H.f[0] - 2, sh[0] + 4, draw), lerp(H.f[1] + 1, sh[1] - 1, draw)];
    }
    var shB = [sh[0] - 3, sh[1] + 2], shF = [sh[0] + 3, sh[1] + 2];
    var elB = ik(shB[0], shB[1], H.b[0], H.b[1], 15, 15, 1);
    limb(g, [shB, elB, H.b], armW, shade(skin, 0.74), null);
    if (look.held === 'shield') drawHeld(g, 'shield', H.b, 0, { acc: acc, time: time, seed: seed });

    /* torso: tunic, belt, sash */
    var tgrad = g.createLinearGradient(sh[0] - 9 * b, 0, sh[0] + 9 * b, 0);
    tgrad.addColorStop(0, rgba(shade(top, 0.78), 1)); tgrad.addColorStop(0.7, rgba(top, 1)); tgrad.addColorStop(1, rgba(shade(top, 1.18), 1));
    g.fillStyle = tgrad; g.beginPath();
    g.moveTo(sh[0] - 8.4 * b, sh[1] + 1.5); g.quadraticCurveTo(sh[0], sh[1] - 2.2, sh[0] + 8.4 * b, sh[1] + 1.5);
    g.lineTo(hipX + 7.2 * b, hipY - 2); g.lineTo(hipX - 7.2 * b, hipY - 2); g.closePath(); g.fill();
    g.strokeStyle = rgba(acc, 0.95); g.lineWidth = 2.2; g.beginPath(); g.moveTo(sh[0] - 6 * b, sh[1] + 2); g.lineTo(hipX + 6 * b, hipY - 3); g.stroke();
    g.strokeStyle = rgba(rim, rimA); g.lineWidth = 1.1; g.beginPath(); g.moveTo(sh[0] + 8.4 * b, sh[1] + 1.5); g.lineTo(hipX + 7.2 * b, hipY - 2); g.stroke();

    /* skirt / dhoti with a hem that sways */
    var sway = Math.sin(time * 2.2 + seed) * 0.8 + mv * Math.sin(ph) * 3 + wind * 1.4;
    var sg = g.createLinearGradient(0, hipY - 4, 0, hipY + 24);
    sg.addColorStop(0, rgba(shade(cloth, 1.08), 1)); sg.addColorStop(1, rgba(shade(cloth, 0.7), 1));
    g.fillStyle = sg; g.beginPath();
    g.moveTo(hipX - 8 * b, hipY - 4); g.lineTo(hipX + 8 * b, hipY - 4);
    g.quadraticCurveTo(hipX + 11 * b + sway, hipY + 10, hipX + 10 * b + sway * 1.4, hipY + 23 - kneel * 6);
    g.lineTo(hipX + 3 + sway, hipY + 21 - kneel * 5); g.lineTo(hipX - 4 + sway * 0.6, hipY + 24 - kneel * 6);
    g.quadraticCurveTo(hipX - 11 * b + sway * 0.5, hipY + 10, hipX - 8 * b, hipY - 4); g.closePath(); g.fill();
    g.fillStyle = rgba(acc, 1); g.fillRect(hipX - 8 * b, hipY - 5, 16 * b, 2.6);
    g.strokeStyle = rgba(shade(cloth, 0.55), 0.6); g.lineWidth = 0.7;
    g.beginPath(); g.moveTo(hipX + 1, hipY - 2); g.lineTo(hipX + 2 + sway * 0.7, hipY + 20); g.stroke();

    /* front leg over the skirt */
    leg(hipF, kF, footF, false);

    /* neck + head(s) */
    limb(g, [[sh[0] + 0.4, sh[1] + 1], [head[0] - 0.4, head[1] + 7]], 5 * b, skin, null);
    var headR = 8.5 * (A.kind === 'giant' ? 1.04 : 1) * (look.build === 'slim' ? 0.95 : 1);
    var ho = { skin: skin, look: look, acc: acc, cloth: cloth, time: time, seed: seed, wind: wind, rim: rim, rimA: rimA * 0.8, roar: roar, glowEye: glowC, glowAmt: 0.5 + 0.5 * (1 - sky.amb) };
    if (A.kind === 'giant' && look.heads > 1) {
      var rows = pyramid(look.heads), idx = 0;
      for (var rr = rows.length - 1; rr >= 0; rr--) {
        var cnt = rows[rr], hy = head[1] - rr * 10.5 - (rr > 0 ? 2 : 0);
        for (var cc = 0; cc < cnt; cc++) {
          var hx = head[0] + (cc - (cnt - 1) / 2) * 12.2 + Math.sin(time * 1.3 + idx * 1.7) * 0.5;
          var sub = {}; for (var kk in ho) sub[kk] = ho[kk];
          sub.look = { hair: 'none', headgear: rr === rows.length - 1 && cnt === 1 ? look.headgear : (look.headgear === 'crown' || look.headgear === 'horns' ? look.headgear : 'none') };
          drawHead(g, hx, hy + (rr > 0 ? 0 : 0), headR * 0.78, sub); idx++;
        }
      }
      var topRow = rows.length - 1;
      if (look.headgear === 'crown' && rows[topRow] > 1) { /* one crown over the whole pyramid */ headgear(g, 'crown', head[0], head[1] - topRow * 10.5 - 5, headR * 0.9, skin, { acc: acc, cloth: cloth }); }
    } else {
      drawHead(g, head[0], head[1], headR, ho);
    }

    /* front arm + items */
    var elF = ik(shF[0], shF[1], H.f[0], H.f[1], 15, 15, 1);
    limb(g, [shF, elF, H.f], armW, skin, rim, rimA * 0.8);
    g.fillStyle = rgba(skin, 1); g.beginPath(); g.arc(H.f[0], H.f[1], 2.9 * b, 0, TAU); g.fill();

    var held = look.held, hang;
    /* angle of the weapon for each pose, blended */
    var idleAng = held === 'staff' ? -1.35 : held === 'torch' || held === 'lamp' ? -1.45 : held === 'spear' ? -1.25 : -1.05;
    hang = idleAng + (aa - idleAng) * aim + (0.85 - idleAng) * swing + (-1.5 - idleAng) * Math.max(raise, joy) + (-1.1 - idleAng) * roar + (-0.4 - idleAng) * hurt;
    if (held === 'bow') {
      var a = [Math.cos(aa), Math.sin(aa)], n = [-a[1], a[0]], hand = H.f, bw = lerp(0.9, 1.0, aim);
      var T1 = [hand[0] + n[0] * 18 * bw - a[0] * 3, hand[1] + n[1] * 18 * bw - a[1] * 3], T2 = [hand[0] - n[0] * 18 * bw - a[0] * 3, hand[1] - n[1] * 18 * bw - a[1] * 3];
      var bend = 10 + draw * 5;
      g.strokeStyle = rgba([156, 106, 52], 1); g.lineWidth = 2.5; g.lineCap = 'round';
      g.beginPath(); g.moveTo(T1[0], T1[1]); g.quadraticCurveTo(hand[0] + a[0] * bend, hand[1] + a[1] * bend, T2[0], T2[1]); g.stroke();
      g.strokeStyle = rgba(acc, 0.85); g.lineWidth = 0.9; g.beginPath(); g.moveTo(T1[0] + 0.6, T1[1] - 0.6); g.quadraticCurveTo(hand[0] + a[0] * (bend + 1), hand[1] + a[1] * (bend + 1) - 0.8, T2[0] + 0.6, T2[1] - 0.6); g.stroke();
      var sv = aim > 0.05 ? [lerp(hand[0] - a[0] * 2, H.b[0], draw), lerp(hand[1] - a[1] * 2, H.b[1], draw)] : [hand[0] - a[0] * 3, hand[1] - a[1] * 3];
      g.strokeStyle = 'rgba(245,238,214,0.9)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(T1[0], T1[1]); g.lineTo(sv[0], sv[1]); g.lineTo(T2[0], T2[1]); g.stroke();
      if (draw > 0.04) {
        var nock = [sv[0], sv[1]], tipA = [sv[0] + a[0] * 38, sv[1] + a[1] * 38];
        g.strokeStyle = rgba([232, 214, 170], 1); g.lineWidth = 1.5; g.beginPath(); g.moveTo(nock[0], nock[1]); g.lineTo(tipA[0], tipA[1]); g.stroke();
        g.fillStyle = rgba([226, 230, 240], 1); g.beginPath(); g.moveTo(tipA[0] + a[0] * 5, tipA[1] + a[1] * 5); g.lineTo(tipA[0] - a[1] * 2, tipA[1] + a[0] * 2); g.lineTo(tipA[0] + a[1] * 2, tipA[1] - a[0] * 2); g.closePath(); g.fill();
        g.strokeStyle = rgba(acc, 1); g.lineWidth = 1; g.beginPath(); g.moveTo(nock[0] + a[0] * 2, nock[1] + a[1] * 2); g.lineTo(nock[0] + a[0] * 7 - a[1] * 2, nock[1] + a[1] * 7 + a[0] * 2); g.moveTo(nock[0] + a[0] * 2, nock[1] + a[1] * 2); g.lineTo(nock[0] + a[0] * 7 + a[1] * 2, nock[1] + a[1] * 7 - a[0] * 2); g.stroke();
        add(g, function () { glow(g, tipA[0], tipA[1], 8, acc, 0.35 * draw); });
      }
    } else if (held !== 'none' && held !== 'shield') {
      drawHeld(g, held, H.f, hang, { acc: acc, time: time, seed: seed });
    }
    if (held === 'bow' && aim > 0.05 && draw > 0.04) {
      var elB2 = ik(shB[0], shB[1], H.b[0], H.b[1], 15, 15, 1);
      limb(g, [shB, elB2, H.b], armW, skin, rim, rimA * 0.6);
      g.fillStyle = rgba(skin, 1); g.beginPath(); g.arc(H.b[0], H.b[1], 2.7 * b, 0, TAU); g.fill();
    }
    /* fireline glow on a casting hand */
    if (P.glow > 0.05) add(g, function () { glow(g, H.f[0], H.f[1], 18, auraC, 0.5 * P.glow); glow(g, H.b[0], H.b[1], 14, auraC, 0.35 * P.glow); });
    g.restore();
  }

  /* ======================================================================
     DRAGON
     ====================================================================== */
  function drawDragon(g, c) {
    var L = c.L, A = c.A, st = c.st, P = st.P, look = A.look, S = c.S, time = S.time, sky = c.sky;
    var sc = look.scale, k = L.k * sc, d = st.f, seed = A.seed;
    var body = hex(look.skin) || [60, 90, 60], wing = hex(look.cloth) || [110, 40, 50], acc = hex(look.accent), fire = hex(look.glow) || [255, 140, 50];
    var alt = (36 + st.y * 60) * (1 - P.fall) + Math.sin(time * 1.6 + seed) * 2 * (1 - P.fall);
    var rim = sky.light, rimA = 0.3 + 0.35 * (1 - sky.amb * 0.4);
    g.save(); g.translate(st.x, L.fy - alt * L.k * sc * 1.25); g.scale(d * k * 1.25, k * 1.25);
    if (P.fall > 0.01) g.rotate(-P.fall * 0.5);
    var N = 16, pts = [], flapT = time * (4.2 + P.roar * 1.5), flap = Math.sin(flapT);
    var roar = P.roar + P.swing, hurt = P.hurt;
    for (var i = 0; i <= N; i++) {
      var t = i / N;
      var x = -64 + t * 104 - hurt * 8 * t, y = Math.sin(time * 2.2 - t * 4.8 + seed) * 6 * (1 - t * 0.5) + (1 - t) * (1 - t) * 20 - smooth((t - 0.75) / 0.25) * (14 + roar * 8) + flap * 3 * (1 - t);
      pts.push([x, y]);
    }
    function wdt(t) { return 2.2 + 13 * Math.exp(-Math.pow((t - 0.56) / 0.27, 2)); }
    function normalAt(i) { var a = pts[Math.max(0, i - 1)], b = pts[Math.min(N, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; }
    /* far wing */
    function wingShape(sign, dark) {
      var R = pts[9], fl = flap * (sign > 0 ? 1 : 0.85);
      var el = [R[0] - 6 + fl * -4, R[1] - 24 - fl * 10], tip = [R[0] - 38 - fl * 6, R[1] - 34 - fl * 26 + 12], t2 = [R[0] - 56, R[1] - 6 - fl * 16], t3 = [R[0] - 34, R[1] + 10 - fl * 8];
      g.fillStyle = rgba(dark ? shade(wing, 0.6) : wing, 0.96);
      g.beginPath(); g.moveTo(R[0], R[1]); g.lineTo(el[0], el[1]); g.lineTo(tip[0], tip[1]);
      g.quadraticCurveTo((tip[0] + t2[0]) / 2 + 2, (tip[1] + t2[1]) / 2 + 9, t2[0], t2[1]);
      g.quadraticCurveTo((t2[0] + t3[0]) / 2 + 2, (t2[1] + t3[1]) / 2 + 8, t3[0], t3[1]);
      g.quadraticCurveTo((t3[0] + R[0]) / 2, (t3[1] + R[1]) / 2 + 6, R[0] + 4, R[1] + 4); g.closePath(); g.fill();
      g.strokeStyle = rgba(dark ? shade(body, 0.6) : body, 1); g.lineWidth = 1.8; g.lineCap = 'round';
      g.beginPath(); g.moveTo(R[0], R[1]); g.lineTo(el[0], el[1]); g.lineTo(tip[0], tip[1]); g.moveTo(el[0], el[1]); g.lineTo(t2[0], t2[1]); g.moveTo(el[0], el[1]); g.lineTo(t3[0], t3[1]); g.stroke();
      if (!dark) { g.strokeStyle = rgba(rim, rimA * 0.7); g.lineWidth = 0.8; g.beginPath(); g.moveTo(R[0], R[1] - 1); g.lineTo(el[0], el[1] - 1); g.lineTo(tip[0], tip[1] - 1); g.stroke(); }
    }
    wingShape(-1, true);
    /* hind leg */
    var hl = pts[6]; limb(g, [[hl[0], hl[1] + 4], [hl[0] - 5, hl[1] + 18], [hl[0] - 1, hl[1] + 26]], 4.6, shade(body, 0.7), null);
    /* body ribbon */
    g.beginPath();
    for (var u = 0; u <= N; u++) { var nn = normalAt(u), w = wdt(u / N) * 0.5; if (u === 0) g.moveTo(pts[u][0] + nn[0] * w, pts[u][1] + nn[1] * w); else g.lineTo(pts[u][0] + nn[0] * w, pts[u][1] + nn[1] * w); }
    for (var v = N; v >= 0; v--) { var n2 = normalAt(v), w2 = wdt(v / N) * 0.5; g.lineTo(pts[v][0] - n2[0] * w2, pts[v][1] - n2[1] * w2); }
    g.closePath();
    var bg = g.createLinearGradient(0, -22, 0, 22); bg.addColorStop(0, rgba(shade(body, 1.2), 1)); bg.addColorStop(0.55, rgba(body, 1)); bg.addColorStop(1, rgba(acc || shade(body, 1.5), 1));
    g.fillStyle = bg; g.fill();
    g.strokeStyle = rgba(rim, rimA); g.lineWidth = 1.1; g.beginPath();
    for (var r2 = 1; r2 <= N; r2++) { var n3 = normalAt(r2), w3 = wdt(r2 / N) * 0.5; if (r2 === 1) g.moveTo(pts[r2][0] + n3[0] * w3, pts[r2][1] + n3[1] * w3); else g.lineTo(pts[r2][0] + n3[0] * w3, pts[r2][1] + n3[1] * w3); }
    g.stroke();
    /* spikes along the back */
    g.fillStyle = rgba(acc || [230, 200, 120], 1);
    for (var s = 2; s < N - 1; s += 2) { var ns = normalAt(s), ws = wdt(s / N) * 0.5, sx = pts[s][0] + ns[0] * ws, sy = pts[s][1] + ns[1] * ws; g.beginPath(); g.moveTo(sx - 2.4, sy + 0.5); g.lineTo(sx + ns[0] * 6 + 1, sy + ns[1] * 6); g.lineTo(sx + 2.4, sy + 0.5); g.closePath(); g.fill(); }
    /* front leg */
    var fl = pts[10]; limb(g, [[fl[0], fl[1] + 5], [fl[0] + 5, fl[1] + 16], [fl[0] + 2, fl[1] + 24]], 4.8, body, rim, rimA * 0.6);
    wingShape(1, false);
    /* head */
    var hp = pts[N], nk = pts[N - 2], ha = Math.atan2(hp[1] - nk[1], hp[0] - nk[0]) + 0.1 - hurt * 0.4;
    g.save(); g.translate(hp[0], hp[1]); g.rotate(ha);
    var jaw = 0.12 + roar * 0.55;
    g.fillStyle = rgba(shade(body, 0.8), 1); g.beginPath(); g.moveTo(-2, 1); g.lineTo(18, 2 + jaw * 14); g.lineTo(19, 5 + jaw * 15); g.lineTo(2, 7 + jaw * 6); g.closePath(); g.fill();
    var hg = g.createLinearGradient(0, -8, 0, 7); hg.addColorStop(0, rgba(shade(body, 1.25), 1)); hg.addColorStop(1, rgba(body, 1));
    g.fillStyle = hg; g.beginPath(); g.moveTo(-6, -6); g.quadraticCurveTo(8, -9, 24, -2); g.lineTo(23, 2); g.quadraticCurveTo(10, 4, -4, 7); g.closePath(); g.fill();
    g.strokeStyle = rgba(acc || [230, 200, 120], 1); g.lineWidth = 2.2; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-4, -6); g.quadraticCurveTo(-12, -12, -18, -8); g.stroke(); g.beginPath(); g.moveTo(-1, -7); g.quadraticCurveTo(-5, -15, -12, -15); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.8)'; for (var tt = 0; tt < 3; tt++) { g.beginPath(); g.moveTo(14 + tt * 3, 2 + jaw * 12 * 0.2); g.lineTo(15 + tt * 3, 5 + jaw * 8); g.lineTo(16.5 + tt * 3, 2); g.fill(); }
    add(g, function () { glow(g, 8, -3, 9, fire, 0.8); });
    g.fillStyle = rgba(mix(fire, [255, 255, 220], 0.6), 1); g.beginPath(); g.ellipse(8, -3, 2.6, 1.6, 0.2, 0, TAU); g.fill();
    g.restore();
    /* fire breath */
    if (roar > 0.15) {
      var mx = hp[0] + Math.cos(ha) * 24, my = hp[1] + Math.sin(ha) * 24 + 4, len = 70 * roar;
      add(g, function () {
        for (var q = 0; q < 26; q++) {
          var age = ((time * 2.4 + hash(q * 1.3 + seed)) % 1), xx = mx + Math.cos(ha + 0.06) * age * len + (hash(q) - 0.5) * 4, yy = my + Math.sin(ha + 0.06) * age * len + age * age * 12 + (hash(q * 3.1) - 0.5) * age * 14;
          glow(g, xx, yy, 5 + age * 15, mix([255, 230, 150], fire, age), (1 - age) * 0.55 * Math.min(1, roar * 1.4));
        }
      });
    }
    g.restore();
  }

  /* ======================================================================
     SPIRIT — a being of light
     ====================================================================== */
  function drawSpirit(g, c) {
    var L = c.L, A = c.A, st = c.st, P = st.P, look = A.look, S = c.S, time = S.time;
    var col = hex(look.glow) || hex(look.accent), core = mix(col, [255, 255, 255], 0.65);
    var alt = (30 + st.y * 70 + Math.sin(time * 1.7 + A.seed) * 3) * L.k * look.scale, r = 7 * L.k * look.scale * (1 + P.glow * 1.1 + P.joy * 0.6);
    var x = st.x, y = L.fy - alt;
    add(g, function () {
      glow(g, x, y, r * 6, col, 0.28 + 0.25 * P.glow);
      for (var i = 0; i < 12; i++) {
        var tt = i / 12, wob = Math.sin(time * 3 - tt * 5 + A.seed) * r * 0.8 * tt;
        glow(g, x - st.f * tt * r * 4, y + wob + tt * r * 0.8, r * (1 - tt * 0.7), col, 0.32 * (1 - tt));
      }
      glow(g, x, y, r * 1.8, core, 0.8);
    });
    g.fillStyle = rgba(core, 1); g.beginPath(); g.arc(x, y, r * 0.62, 0, TAU); g.fill();
    for (var s = 0; s < 6; s++) {
      var a = time * 1.4 + s * 1.05 + A.seed;
      add(g, function () { glow(g, x + Math.cos(a) * r * 2.2, y + Math.sin(a * 1.3) * r * 1.4, r * 0.7, col, 0.5); });
    }
  }

  K.drawActor = function (g, c) {
    if (c.A.kind === 'dragon') drawDragon(g, c);
    else if (c.A.kind === 'spirit') drawSpirit(g, c);
    else drawHuman(g, c);
  };
  K.anchor = anchor;
  K.extent = extent;
  K.pose = pose;
  K.hex = hex;
  K.h = { glow: glow, add: add, ik: ik, limb: limb, shade: shade, flame: flame };
})(window);
