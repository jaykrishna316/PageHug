// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-5594b26e
/* =========================================================================
   story-career.js — the career timeline template.

   Give it dates ("born 1995, high school 2009-2013, college, first job ...") and a
   person walks through them as the page scrolls: they grow up, the skyline fills
   in, each stage gets its own building, a year counter ticks along the top, and at
   the end of the page there is a celebration.

   Needs: js/story-career-schema.js, js/story-strip.js, js/story-kit-actors.js (the cast)
   and js/story-kit.js (sky presets, shared helpers).
   Register:  FUSE.Career.register(rawConfig [, { standalone: true }])
   ========================================================================= */
(function (global) {
  'use strict';
  var FUSE = global.FUSE, K = FUSE.StoryKit, X = FUSE.Story.util;
  var clamp = X.clamp, lerp = X.lerp, smooth = X.smooth, hash = X.hash, mix = X.mix, rgba = X.rgba, TAU = Math.PI * 2;
  var Career = FUSE.Career = FUSE.Career || { specs: {} };
  var Schema = FUSE.CareerSchema;

  var SKY_FOR = { born: 'dawn', school: 'day', college: 'gold', job: 'day', promo: 'gold', move: 'dusk', award: 'gold', family: 'dawn', custom: 'day' };
  var SCALE_START = { born: 0.36, school: 0.56, college: 0.92 };
  var EMP = [[58, 86, 150], [150, 70, 80], [60, 120, 100], [120, 84, 150], [170, 110, 50], [50, 110, 140], [140, 60, 120]];
  var TOPS = { born: [238, 168, 120], school: [232, 170, 60], college: [150, 62, 70], job: null };

  function hex(c) { return K.hex(c); }
  function glow(g, x, y, r, c, a) { K.h.glow(g, x, y, r, c, a); }
  function add(g, fn) { K.h.add(g, fn); }
  function hashStr(s) { var h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 9973; return h / 97; }
  function col(a, al) { return rgba(a, al == null ? 1 : al); }

  /* ---------- plan: turn dates into scroll segments (cached per spec) ---------- */
  var P0 = 0.02, P1 = 0.9;
  function plan(spec) {
    if (spec._plan) return spec._plan;
    var ms = spec.milestones, n = ms.length, segs = [], total = 0, i;
    var spanAll = Math.max(0.5, spec.end - ms[0].from);
    for (i = 0; i < n; i++) {
      var s = ms[i].from, e = i < n - 1 ? ms[i + 1].from : spec.end;
      if (e <= s) e = s + 0.25;
      var w = spec.scale === 'even' ? 1 : Math.max(e - s, spanAll * 0.09);
      segs.push({ i: i, m: ms[i], s: s, e: e, w: w }); total += w;
    }
    var acc = P0;
    segs.forEach(function (sg) { sg.a = acc; acc += (P1 - P0) * sg.w / total; sg.b = acc; sg.c = (sg.a + sg.b) / 2; });
    segs[0].a = 0; segs[n - 1].b = 1;
    var beats = segs.map(function (sg, k) {
      var m = sg.m, r = rangeText(m, k === n - 1 ? spec : null);
      return { from: sg.a, caption: r + ' · ' + m.label + (m.org ? ', ' + m.org : '') + (m.place && !m.org ? ', ' + m.place : '') };
    });
    beats.push({ from: spec.finale.at, caption: spec.finale.word + (spec.finale.note ? ': ' + spec.finale.note : '') });
    /* sky keys */
    var sky = [];
    segs.forEach(function (sg, k) {
      var t = SKY_FOR[sg.m.kind]; if (sg.m.kind === 'job' && sg.m.org && hashStr(sg.m.org) % 2 > 1) t = 'gold';
      sky.push({ at: k === 0 ? 0 : sg.c, t: t });
    });
    sky.push({ at: 0.86, t: 'dusk' }, { at: 0.95, t: 'night' });
    spec._plan = { segs: segs, beats: beats, sky: sky, total: total };
    return spec._plan;
  }
  function rangeText(m, specIfLast) {
    function y(raw) { return /^\d{4}/.test(raw) ? raw.slice(0, 4) : (raw === 'present' ? 'now' : raw); }
    var from = y(m.fromRaw);
    if (m.kind === 'born') return from;
    var to = m.toRaw ? y(m.toRaw) : (specIfLast ? y(specIfLast.endRaw) : '');
    return to && to !== from ? from + '–' + to : from;
  }
  function segAt(pl, p) {
    var segs = pl.segs, i = 0;
    while (i < segs.length - 1 && segs[i + 1].a <= p) i++;
    return segs[i];
  }
  function dateAt(pl, p) {
    var sg = segAt(pl, p), u = clamp((p - sg.a) / Math.max(0.0001, sg.b - sg.a), 0, 1);
    return lerp(sg.s, sg.e, u);
  }

  /* ---------- sky ---------- */
  function skyAt(keys, p) {
    var SKY = K.SKY, i = 0;
    while (i < keys.length - 1 && keys[i + 1].at <= p) i++;
    var a = SKY[keys[i].t], b = SKY[keys[Math.min(i + 1, keys.length - 1)].t], u = 0;
    if (keys[i + 1] && keys[i + 1].at > keys[i].at && p < keys[keys.length - 1].at) u = smooth((p - keys[i].at) / (keys[i + 1].at - keys[i].at));
    var o = {};
    ['top', 'mid', 'low', 'cloud', 'light', 'base', 'orb'].forEach(function (nm) { o[nm] = mix(a[nm], b[nm], u); });
    o.amb = lerp(a.amb, b.amb, u);
    return o;
  }

  function layout(S) {
    var c = S.cache.CL;
    if (c && c.W === S.W && c.H === S.H) return c;
    var W = S.W, H = S.H, gh = clamp(H * 0.2, 20, 36), fy = H - gh * 0.55, k = fy * 0.0064;
    return (S.cache.CL = { W: W, H: H, gh: gh, gTop: H - gh, fy: fy, k: k, u: H / 170 });
  }

  /* ---------- the person, aged by the story ---------- */
  function personAt(spec, pl, p, L, S) {
    var sg = segAt(pl, p), nx = pl.segs[Math.min(sg.i + 1, pl.segs.length - 1)];
    var u = clamp((p - sg.a) / Math.max(0.0001, sg.b - sg.a), 0, 1);
    function sc(m) { return SCALE_START[m.kind] != null ? SCALE_START[m.kind] : 1; }
    var scale = sg === nx ? sc(sg.m) : lerp(sc(sg.m), sc(nx.m), smooth(u));
    function top(m, idx) {
      if (TOPS[m.kind]) return TOPS[m.kind];
      var sh = hex(spec.person.shirt); return idx != null && m.kind === 'job' ? mix(sh, [30, 36, 60], 0.55) : sh;
    }
    var t0 = top(sg.m, sg.i), t1 = top(nx.m, nx.i), tc = sg === nx ? t0 : mix(t0, t1, smooth(clamp((u - 0.6) / 0.4, 0, 1)));
    var hx = function (c) { return '#' + c.map(function (v) { v = Math.round(clamp(v, 0, 255)); return (v < 16 ? '0' : '') + v.toString(16); }).join(''); };
    var adult = scale > 0.8;
    return {
      id: 'me', kind: 'human', seed: 3.7,
      look: { skin: spec.person.skin, cloth: adult ? '#2a2f48' : '#3a4a78', top: hx(tc), accent: '#f0c050', hair: spec.person.hair, hairColor: spec.person.hairColor, headgear: 'none', cape: null, held: 'none', build: scale < 0.7 ? 'slim' : 'average', scale: scale, glow: null }
    };
  }

  /* ---------- scenery ---------- */
  function drawSky(g, L, S, sky, p) {
    var gr = g.createLinearGradient(0, 0, 0, L.gTop);
    gr.addColorStop(0, col(sky.top)); gr.addColorStop(0.55, col(sky.mid)); gr.addColorStop(1, col(sky.low));
    g.fillStyle = gr; g.fillRect(0, 0, L.W, L.H);
    /* stars at night */
    if (sky.amb < 0.35) {
      var a = (0.35 - sky.amb) / 0.25;
      for (var i = 0; i < 50; i++) { var tw = 0.5 + 0.5 * Math.sin(S.time * (1 + hash(i) * 2) + i * 5); g.fillStyle = 'rgba(255,246,220,' + (0.7 * a * tw * clamp(1, 0, 1)) + ')'; g.fillRect(hash(i * 3.7) * L.W, hash(i * 9.1) * L.gTop * 0.8, 1.3, 1.3); }
    }
    /* sun / moon drifting across the whole journey */
    var ox = L.W * (0.12 + 0.76 * p), oy = L.gTop * (0.62 - 0.38 * Math.sin(p * Math.PI)), r = L.H * 0.1;
    add(g, function () { glow(g, ox, oy, r * 5, sky.orb, 0.4); });
    g.fillStyle = col(sky.orb, 0.92); g.beginPath(); g.arc(ox, oy, r, 0, TAU); g.fill();
    /* clouds */
    if (sky.amb > 0.3) {
      for (var c = 0; c < 6; c++) {
        var cx = ((hash(c * 5.1) * L.W * 1.6 - S.camX * 0.12 + S.time * (3 + hash(c) * 4)) % (L.W * 1.6) + L.W * 1.6) % (L.W * 1.6) - L.W * 0.2, cy = L.H * (0.1 + hash(c * 2.3) * 0.28), cw = L.H * (0.28 + hash(c) * 0.22);
        g.fillStyle = col(sky.cloud, 0.28 * sky.amb);
        g.beginPath(); g.ellipse(cx, cy, cw, cw * 0.24, 0, 0, TAU); g.ellipse(cx + cw * 0.4, cy - cw * 0.1, cw * 0.55, cw * 0.2, 0, 0, TAU); g.fill();
      }
    }
  }

  function silCol(sky, haze) { return mix(sky.base, mix(sky.mid, sky.low, 0.4), haze); }

  function drawHills(g, L, S, sky, camX) {
    var c = silCol(sky, 0.55), off = camX * 0.2;
    g.fillStyle = col(c); g.beginPath(); g.moveTo(0, L.gTop);
    for (var x = 0; x <= L.W + 8; x += 8) { var wx = x + off; g.lineTo(x, L.gTop - L.H * (0.12 + 0.09 * Math.sin(wx * 0.006) + 0.05 * Math.sin(wx * 0.017 + 2))); }
    g.lineTo(L.W, L.gTop); g.closePath(); g.fill();
  }

  /* the skyline fills in as the career goes on: village roofs early, towers late */
  function drawSkyline(g, L, S, sky, camX, p) {
    var c = silCol(sky, 0.5), off = camX * 0.5, step = L.H * 0.17, start = Math.floor(off / step) - 1, n = Math.ceil(L.W / step) + 3;
    var night = clamp((0.45 - sky.amb) / 0.3, 0, 1);
    for (var i = start; i < start + n; i++) {
      var wx = i * step, sx = wx - off, prog = clamp((wx * 2.2) / (S.worldLen * 1.1 + 1), 0, 1);
      var skip = hash(i * 1.7) < 0.28 * (1 - prog * 0.6); if (skip) continue;
      var tall = (0.1 + hash(i * 3.3) * (0.1 + 0.34 * prog)) * L.H, w = step * (0.55 + hash(i * 5.9) * 0.5);
      g.fillStyle = col(c); g.fillRect(sx, L.gTop - tall, w, tall + 1);
      if (tall < L.H * 0.2 && prog < 0.45) { g.beginPath(); g.moveTo(sx - 2, L.gTop - tall); g.lineTo(sx + w / 2, L.gTop - tall - w * 0.4); g.lineTo(sx + w + 2, L.gTop - tall); g.fill(); }
      if (night > 0.05) for (var wy = L.gTop - tall + 5; wy < L.gTop - 5; wy += 8) for (var wxx = sx + 3; wxx < sx + w - 3; wxx += 7) if (hash(i * 7 + wy * 0.13 + wxx * 0.07) > 0.62) { g.fillStyle = 'rgba(255,210,120,' + (0.7 * night) + ')'; g.fillRect(wxx, wy, 2.4, 3); }
    }
  }

  function drawGround(g, L, S, sky, camX) {
    var gr = g.createLinearGradient(0, L.gTop, 0, L.H);
    gr.addColorStop(0, col(mix([70, 66, 76], sky.low, 0.25 * sky.amb))); gr.addColorStop(1, col(mix([22, 20, 30], sky.base, 0.4)));
    g.fillStyle = gr; g.fillRect(0, L.gTop, L.W, L.gh + 1);
    g.fillStyle = 'rgba(255,255,255,0.07)'; g.fillRect(0, L.gTop, L.W, 1.2);
    /* road dashes slide with the world */
    var step = L.H * 0.34, off = camX % step;
    g.fillStyle = 'rgba(255,240,200,' + (0.18 + 0.1 * sky.amb) + ')';
    for (var x = -off; x < L.W + step; x += step) g.fillRect(x, L.gTop + L.gh * 0.62, step * 0.36, 1.6);
    /* years as little milestone posts every "decade" feel: one post per station border */
  }

  /* ---------- stations ---------- */
  function rect(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
  function windowsGrid(g, x, y, w, h, cols, rows, lit, seed, night, S) {
    var cw = w / (cols * 1.7 + 0.7), rh = h / (rows * 1.6 + 0.6);
    for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
      var on = hash(seed + r * 7.1 + c * 3.3) < lit, wx = x + cw * 0.7 + c * cw * 1.7, wy = y + rh * 0.6 + r * rh * 1.6;
      g.fillStyle = on ? 'rgba(255,214,130,' + (0.55 + 0.4 * night) + ')' : 'rgba(30,40,70,0.55)';
      g.fillRect(wx, wy, cw, rh);
      if (on && night > 0.2) add(g, function () { glow(g, wx + cw / 2, wy + rh / 2, cw * 2.2, [255, 200, 110], 0.25 * night); });
    }
  }
  function drawStation(g, L, S, sky, sx, base, m, idx, sg, vis) {
    var u = L.u, night = clamp((0.5 - sky.amb) / 0.35, 0, 1), body = mix([210, 200, 190], sky.low, 0.15 * sky.amb), dark = mix(body, sky.base, 0.55 - 0.3 * sky.amb);
    var shade = function (c, f) { return [c[0] * f, c[1] * f, c[2] * f]; };
    var kind = m.kind, hh = 40 * u, label = m.org || m.label;
    g.save();
    if (kind === 'born' || kind === 'family') {
      var wc = kind === 'born' ? [230, 188, 150] : [220, 150, 140], w = 58 * u, h = 34 * u; hh = h + 20 * u;
      rect(g, sx - w / 2, base - h, w, h, col(mix(wc, sky.base, 0.3 * (1 - sky.amb))));
      g.fillStyle = col(mix([150, 70, 60], sky.base, 0.4 * (1 - sky.amb))); g.beginPath(); g.moveTo(sx - w / 2 - 5 * u, base - h); g.lineTo(sx, base - h - 22 * u); g.lineTo(sx + w / 2 + 5 * u, base - h); g.fill();
      rect(g, sx - 5 * u, base - 17 * u, 10 * u, 17 * u, col(shade(wc, 0.55)));
      g.fillStyle = 'rgba(255,214,130,' + (0.7 + 0.3 * night) + ')'; g.fillRect(sx - w / 2 + 6 * u, base - h + 8 * u, 10 * u, 9 * u); g.fillRect(sx + w / 2 - 16 * u, base - h + 8 * u, 10 * u, 9 * u);
      add(g, function () { glow(g, sx, base - h * 0.5, w * 0.9, [255, 200, 120], 0.12 + 0.2 * night); });
      /* chimney smoke */
      for (var s = 0; s < 4; s++) { var age = (S.time * 0.35 + s * 0.25) % 1; g.fillStyle = 'rgba(230,230,240,' + (0.35 * (1 - age)) + ')'; g.beginPath(); g.arc(sx + w * 0.28 + Math.sin(age * 5 + s) * 4 * u, base - h - 18 * u - age * 22 * u, (2 + age * 4) * u, 0, TAU); g.fill(); }
      if (kind === 'born') {
        var bc = [[240, 120, 150], [120, 190, 240], [250, 210, 90]];
        for (var b = 0; b < 3; b++) { var bx = sx + (b - 1) * 14 * u + Math.sin(S.time * 1.3 + b) * 2 * u, by = base - h - 28 * u - b % 2 * 8 * u + Math.sin(S.time * 1.7 + b * 2) * 2 * u; g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(sx + (b - 1) * 4 * u, base - h - 8 * u); g.lineTo(bx, by + 6 * u); g.stroke(); g.fillStyle = col(bc[b]); g.beginPath(); g.ellipse(bx, by, 5 * u, 6.4 * u, 0, 0, TAU); g.fill(); }
        hh += 36 * u;
      } else {
        g.fillStyle = 'rgba(255,90,120,0.95)'; var hx = sx, hy = base - h - 34 * u, hs = 5 * u; g.beginPath(); g.moveTo(hx, hy + hs * 1.3); g.bezierCurveTo(hx - hs * 2.2, hy - hs * 0.2, hx - hs * 0.8, hy - hs * 1.8, hx, hy - hs * 0.5); g.bezierCurveTo(hx + hs * 0.8, hy - hs * 1.8, hx + hs * 2.2, hy - hs * 0.2, hx, hy + hs * 1.3); g.fill(); hh += 20 * u;
      }
    } else if (kind === 'school') {
      var w2 = 92 * u, h2 = 38 * u; hh = h2 + 34 * u;
      var br = mix([196, 98, 78], sky.base, 0.35 * (1 - sky.amb));
      rect(g, sx - w2 / 2, base - h2, w2, h2, col(br));
      rect(g, sx - 14 * u, base - h2 - 18 * u, 28 * u, 18 * u + 1, col(shade(br, 1.08)));
      g.fillStyle = col(shade(br, 0.6)); g.beginPath(); g.moveTo(sx - 18 * u, base - h2 - 18 * u); g.lineTo(sx, base - h2 - 32 * u); g.lineTo(sx + 18 * u, base - h2 - 18 * u); g.fill();
      var sw = Math.sin(S.time * 2.2) * 0.35; g.fillStyle = 'rgba(255,214,120,0.95)'; g.beginPath(); g.arc(sx + sw * 3 * u, base - h2 - 11 * u, 3.4 * u, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1; g.beginPath(); g.moveTo(sx, base - h2 - 32 * u); g.lineTo(sx, base - h2 - 44 * u); g.stroke();
      var fl = Math.sin(S.time * 3) * 2; g.fillStyle = 'rgba(240,80,80,0.95)'; g.beginPath(); g.moveTo(sx, base - h2 - 44 * u); g.lineTo(sx + 12 * u + fl, base - h2 - 41 * u); g.lineTo(sx, base - h2 - 38 * u); g.fill();
      windowsGrid(g, sx - w2 / 2 + 3 * u, base - h2 + 3 * u, w2 * 0.38, h2 - 6 * u, 3, 2, 0.8, idx * 3.1, night, S);
      windowsGrid(g, sx + w2 * 0.12 + 3 * u, base - h2 + 3 * u, w2 * 0.38, h2 - 6 * u, 3, 2, 0.8, idx * 5.3, night, S);
      rect(g, sx - 6 * u, base - 18 * u, 12 * u, 18 * u, col(shade(br, 0.5)));
      hh += 12 * u;
    } else if (kind === 'college') {
      var w3 = 108 * u, h3 = 40 * u; hh = h3 + 30 * u;
      var st = mix([226, 218, 200], sky.base, 0.3 * (1 - sky.amb));
      rect(g, sx - w3 / 2, base - h3, w3, h3, col(shade(st, 0.88)));
      for (var cI = 0; cI < 6; cI++) rect(g, sx - w3 / 2 + 6 * u + cI * (w3 - 16 * u) / 5, base - h3 + 4 * u, 5 * u, h3 - 4 * u, col(shade(st, 1.06)));
      g.fillStyle = col(st); g.beginPath(); g.moveTo(sx - w3 / 2 - 4 * u, base - h3); g.lineTo(sx, base - h3 - 20 * u); g.lineTo(sx + w3 / 2 + 4 * u, base - h3); g.fill();
      g.fillStyle = col(shade(st, 0.7)); g.beginPath(); g.arc(sx, base - h3 - 10 * u, 5 * u, 0, TAU); g.fill();
      rect(g, sx - w3 / 2 - 5 * u, base - 3 * u, w3 + 10 * u, 3 * u, col(shade(st, 0.7)));
      hh += 6 * u;
    } else if (kind === 'job') {
      var ec = EMP[Math.floor(hashStr(m.org || m.label)) % EMP.length], bw = 46 * u, bh = (66 + hash(idx * 4.3) * 26) * u; hh = bh + 14 * u;
      var bc2 = mix(ec, sky.base, 0.45 * (1 - sky.amb) + 0.1);
      var gr = g.createLinearGradient(sx - bw / 2, 0, sx + bw / 2, 0); gr.addColorStop(0, col(shade(bc2, 1.12))); gr.addColorStop(1, col(shade(bc2, 0.78)));
      g.fillStyle = gr; g.fillRect(sx - bw / 2, base - bh, bw, bh);
      windowsGrid(g, sx - bw / 2 + 2 * u, base - bh + 8 * u, bw - 4 * u, bh - 16 * u, 4, 7, 0.55 + 0.3 * night, idx * 11.3, night, S);
      rect(g, sx - bw / 2 - 2 * u, base - bh - 3 * u, bw + 4 * u, 3 * u, col(shade(bc2, 0.6)));
      g.strokeStyle = col(shade(bc2, 0.6)); g.lineWidth = 1.4; g.beginPath(); g.moveTo(sx, base - bh - 3 * u); g.lineTo(sx, base - bh - 14 * u); g.stroke();
      var bl = 0.5 + 0.5 * Math.sin(S.time * 2.4 + idx); add(g, function () { glow(g, sx, base - bh - 14 * u, 6 * u, [255, 80, 80], 0.8 * bl); });
      rect(g, sx - 5 * u, base - 9 * u, 10 * u, 9 * u, col(shade(bc2, 0.45)));
    } else if (kind === 'promo') {
      hh = 46 * u;
      var pc = mix([210, 170, 70], sky.base, 0.3 * (1 - sky.amb));
      rect(g, sx - 28 * u, base - 10 * u, 56 * u, 10 * u, col(shade(pc, 0.8)));
      rect(g, sx - 20 * u, base - 20 * u, 40 * u, 10 * u, col(shade(pc, 0.95)));
      rect(g, sx - 12 * u, base - 30 * u, 24 * u, 10 * u, col(pc));
      g.fillStyle = 'rgba(255,240,160,0.95)'; star(g, sx, base - 40 * u, 7 * u, S.time);
      add(g, function () { glow(g, sx, base - 40 * u, 24 * u, [255, 220, 120], 0.4); });
    } else if (kind === 'move') {
      hh = 40 * u;
      rect(g, sx - 1.6 * u, base - 40 * u, 3.2 * u, 40 * u, col(shade(body, 0.5)));
      g.fillStyle = col([220, 90, 70]); g.beginPath(); g.moveTo(sx - 26 * u, base - 36 * u); g.lineTo(sx + 12 * u, base - 36 * u); g.lineTo(sx + 22 * u, base - 30 * u); g.lineTo(sx + 12 * u, base - 24 * u); g.lineTo(sx - 26 * u, base - 24 * u); g.fill();
      rect(g, sx + 16 * u, base - 14 * u, 16 * u, 14 * u, col([150, 100, 60])); rect(g, sx + 21 * u, base - 18 * u, 6 * u, 4 * u, col([110, 70, 40]));
    } else if (kind === 'award') {
      hh = 46 * u;
      rect(g, sx - 12 * u, base - 12 * u, 24 * u, 12 * u, col(shade(body, 0.7)));
      g.fillStyle = col([240, 200, 70]); g.beginPath(); g.moveTo(sx - 12 * u, base - 40 * u); g.lineTo(sx + 12 * u, base - 40 * u); g.quadraticCurveTo(sx + 11 * u, base - 22 * u, sx, base - 20 * u); g.quadraticCurveTo(sx - 11 * u, base - 22 * u, sx - 12 * u, base - 40 * u); g.fill();
      rect(g, sx - 2 * u, base - 20 * u, 4 * u, 8 * u, col([220, 170, 50]));
      add(g, function () { glow(g, sx, base - 30 * u, 28 * u, [255, 220, 120], 0.35 + 0.15 * Math.sin(S.time * 3)); for (var q = 0; q < 5; q++) { var a = S.time * 1.2 + q * 1.26; glow(g, sx + Math.cos(a) * 18 * u, base - 30 * u + Math.sin(a * 1.4) * 14 * u, 4 * u, [255, 240, 180], 0.7); } });
    } else {
      hh = 40 * u;
      g.fillStyle = col(mix([80, 130, 80], sky.base, 0.5 * (1 - sky.amb))); g.beginPath(); g.moveTo(sx - 40 * u, base); g.quadraticCurveTo(sx, base - 22 * u, sx + 40 * u, base); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(sx, base - 14 * u); g.lineTo(sx, base - 38 * u); g.stroke();
      var f2 = Math.sin(S.time * 3) * 2; g.fillStyle = col([240, 160, 60]); g.beginPath(); g.moveTo(sx, base - 38 * u); g.lineTo(sx + 14 * u + f2, base - 34 * u); g.lineTo(sx, base - 30 * u); g.fill();
    }
    g.restore();
    /* label plate */
    var fs = Math.max(9, Math.min(12, 10.5 * u)), alpha = clamp(vis, 0, 1);
    if (alpha > 0.02 && label) {
      g.save(); g.globalAlpha = alpha; g.font = '600 ' + fs + 'px system-ui, -apple-system, "Segoe UI", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      var tw = g.measureText(label).width + 14, ty = Math.max(fs / 2 + 30, base - hh - 12 * u), th = fs + 8;
      g.fillStyle = 'rgba(14,12,22,0.62)'; roundRect(g, sx - tw / 2, ty - th / 2, tw, th, th / 2); g.fill();
      g.fillStyle = '#fff3d8'; g.fillText(label, sx, ty + 0.5); g.restore();
    }
  }
  function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function star(g, x, y, r, t) { g.beginPath(); for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5 + Math.sin(t) * 0.05, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); }

  /* ---------- HUD: year counter + progress rail ---------- */
  function drawHud(g, L, S, spec, pl, p) {
    var d = dateAt(pl, p), yr = Math.floor(d + 0.02), sg = segAt(pl, p), pad = Math.max(8, L.H * 0.06), W = L.W;
    var big = Math.max(16, Math.min(30, L.H * 0.17));
    g.save();
    g.textBaseline = 'top';
    /* year */
    var shown = S.cache.yr == null ? yr : S.cache.yr; S.cache.yr = shown + (yr - shown) * 0.35; if (Math.abs(S.cache.yr - yr) < 0.05) S.cache.yr = yr;
    g.font = '700 ' + big + 'px system-ui, -apple-system, "Segoe UI", sans-serif'; g.textAlign = 'left';
    g.fillStyle = 'rgba(255,243,216,0.95)'; g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 8;
    g.fillText(String(Math.round(S.cache.yr)), pad, pad * 0.7);
    g.shadowBlur = 0;
    /* age or stage word */
    g.font = '600 ' + Math.max(9, big * 0.38) + 'px system-ui, sans-serif'; g.fillStyle = 'rgba(255,243,216,0.72)';
    var age = Math.max(0, Math.floor(d - spec.milestones[0].from + 0.02));
    var sub = spec.milestones[0].kind === 'born' ? (spec.person.name ? spec.person.name + ', age ' + age : 'age ' + age) : (spec.person.name || '');
    if (sub) g.fillText(sub, pad + 1, pad * 0.7 + big * 1.05);
    /* rail */
    var rx0 = Math.max(110, W * 0.22), rx1 = W - pad, ry = pad * 0.7 + big * 0.5;
    if (rx1 - rx0 > 120) {
      g.strokeStyle = 'rgba(255,243,216,0.25)'; g.lineWidth = 2; g.beginPath(); g.moveTo(rx0, ry); g.lineTo(rx1, ry); g.stroke();
      var pp = clamp((p - P0) / (P1 - P0), 0, 1);
      g.strokeStyle = 'rgba(255,200,90,0.95)'; g.beginPath(); g.moveTo(rx0, ry); g.lineTo(lerp(rx0, rx1, pp), ry); g.stroke();
      pl.segs.forEach(function (s2) { var x = lerp(rx0, rx1, clamp((s2.a - P0) / (P1 - P0), 0, 1)), on = p >= s2.a - 1e-6; g.fillStyle = on ? 'rgba(255,200,90,1)' : 'rgba(255,243,216,0.4)'; g.beginPath(); g.arc(x, ry, on ? 3.2 : 2.4, 0, TAU); g.fill(); });
      g.fillStyle = '#fff'; g.beginPath(); g.arc(lerp(rx0, rx1, pp), ry, 4.4, 0, TAU); g.fill();
    }
    g.restore();
  }

  /* ---------- finale ---------- */
  function drawFinale(g, L, S, spec) {
    var type = spec.finale.type, cT = S.cT, W = L.W, H = L.H;
    if (type === 'fireworks') {
      add(g, function () {
        var cur = Math.floor(cT / 0.45);
        for (var i = Math.max(0, cur - 4); i <= cur; i++) {
          var age = cT - (0.1 + i * 0.45); if (age < 0 || age > 2.1) continue;
          var bx = W * (0.08 + hash(i * 7.3) * 0.84), by = H * (0.14 + hash(i * 3.9) * 0.32), hue = [[255, 220, 130], [255, 150, 120], [160, 220, 255], [255, 190, 255], [170, 255, 190]][i % 5];
          if (age < 0.35) { glow(g, bx, by + (0.35 - age) * H * 1.5, 3, hue, 0.9); continue; }
          var a2 = age - 0.35;
          for (var s = 0; s < 30; s++) { var an = s / 30 * TAU, sp = H * (0.3 + hash(i * 5 + s) * 0.2); glow(g, bx + Math.cos(an) * sp * a2, by + Math.sin(an) * sp * a2 + a2 * a2 * H * 0.32, 3.2, hue, Math.max(0, 1 - a2 / 1.7) * 0.9); }
        }
      });
    } else if (type === 'confetti') {
      var f = smooth(cT / 0.8);
      for (var q = 0; q < 90; q++) {
        var px = (hash(q * 4.1) * W + Math.sin(cT * 1.4 + q) * 14 + W) % W, py = ((hash(q * 9.3) * 0.3 + cT * (0.28 + hash(q) * 0.18)) % 1.25) * H - H * 0.12, cc = [[255, 120, 140], [255, 214, 100], [120, 200, 255], [150, 240, 170], [200, 150, 255]][q % 5];
        g.save(); g.translate(px, py); g.rotate(cT * (2 + hash(q) * 3) + q); g.fillStyle = rgba(cc, 0.9 * f); g.fillRect(-3, -1.6, 6, 3.2 * Math.abs(Math.cos(cT * 3 + q)) + 0.8); g.restore();
      }
    } else if (type === 'stars') {
      add(g, function () { for (var i = 0; i < 70; i++) { var tw = 0.4 + 0.6 * Math.abs(Math.sin(cT * 1.5 + i * 2.1)); glow(g, hash(i * 3.3) * W, hash(i * 8.1) * L.gTop, 5 + hash(i) * 4, [255, 244, 210], 0.6 * tw * smooth(cT / 1.2)); } });
    } else if (type === 'sunrise') {
      var u = smooth(cT / 2.4), sy = lerp(L.gTop + H * 0.3, L.gTop - H * 0.3, u);
      add(g, function () { glow(g, W * 0.5, sy, H * 2.6, [255, 200, 110], 0.45 * u); });
      g.fillStyle = 'rgba(255,236,180,' + (0.95 * u) + ')'; g.beginPath(); g.arc(W * 0.5, sy, H * 0.2, 0, TAU); g.fill();
    }
  }

  /* ---------- the frame ---------- */
  function drawFrame(spec, g, S) {
    var L = layout(S), pl = plan(spec), p = S.p;
    var nS = pl.segs.length, spacing = Math.max(L.H * 4.2, L.W * 0.5);
    S.worldLen = spacing * nS; /* used by the skyline */
    var pe = clamp((p - P0) / (P1 - P0), 0, 1), margin = L.W * 0.3;
    var personX = margin + pe * S.worldLen;
    var camX = personX - L.W * 0.3; S.camX = camX;
    var sky = skyAt(pl.sky, p);
    drawSky(g, L, S, sky, p);
    drawHills(g, L, S, sky, camX);
    drawSkyline(g, L, S, sky, camX, p);
    drawGround(g, L, S, sky, camX);
    /* station buildings, parallax 1 (they live in world space) */
    var base = L.gTop + L.gh * 0.12;
    pl.segs.forEach(function (sg) {
      var wx = margin + clamp((sg.c - P0) / (P1 - P0), 0, 1) * S.worldLen, sx = wx - camX;
      if (sx < -L.H * 1.6 || sx > L.W + L.H * 1.6) return;
      var near = 1 - clamp(Math.abs(sx - L.W * 0.3) / (L.W * 0.55), 0, 1) * 0.55;
      drawStation(g, L, S, sky, sx, base, sg.m, sg.i, sg, near);
    });
    /* the person */
    var A = personAt(spec, pl, p, L, S);
    var cel = S.celebrate, vel = Math.abs(S.vel || 0), mv = cel ? 0 : clamp(vel / 0.02, 0, 1);
    var S2 = S.cache.walk || (S.cache.walk = { ph: 0, last: S.time });
    var dt = clamp(S.time - S2.last, 0, 0.1); S2.last = S.time; S2.ph += mv * dt * 9.5 * (0.6 + A.look.scale * 0.6);
    var PO = K.pose(cel ? 'celebrate' : 'idle');
    var atEnd = p > P1 - 0.005;
    if (atEnd && !cel) PO = K.pose('idle');
    var st = { x: personX - camX, y: 0, P: PO, mv: mv, ph: S2.ph, f: 1, aimAng: 0, dir: 1, vis: 1 };
    var c = { L: { W: L.W, H: L.H, gh: L.gh, gTop: L.gTop, fy: L.fy, k: L.k, WW: L.W }, A: A, st: st, S: S, sky: sky, wind: 0.4 + 0.3 * Math.sin(S.time * 0.5) };
    /* soft ground shadow */
    var ext = K.extent(A); g.fillStyle = 'rgba(0,0,0,0.28)'; g.beginPath(); g.ellipse(st.x, L.fy + 1.5, ext[0] * L.k * 0.8, 3.2 * L.k * A.look.scale * 0.7, 0, 0, TAU); g.fill();
    K.drawActor(g, c);
    /* graduation cap toss at the end of college */
    var csg = pl.segs.filter(function (s) { return s.m.kind === 'college'; })[0];
    if (csg) {
      var tu = (p - (csg.b - (csg.b - csg.a) * 0.22)) / ((csg.b - csg.a) * 0.5);
      if (tu > 0 && tu < 1) {
        var hy = L.fy - 100 * L.k * A.look.scale, cx = st.x + 4 * L.k + tu * 22 * L.k, cy = hy - Math.sin(tu * Math.PI) * 46 * L.k - 6 * L.k * (1 - tu), ang = tu * 9;
        g.save(); g.translate(cx, cy); g.rotate(ang); g.fillStyle = '#1c1c26'; g.beginPath(); g.moveTo(-9 * L.k, 0); g.lineTo(0, -4 * L.k); g.lineTo(9 * L.k, 0); g.lineTo(0, 4 * L.k); g.closePath(); g.fill(); g.fillRect(-4 * L.k, 3 * L.k, 8 * L.k, 3 * L.k); g.fillStyle = '#f0c050'; g.fillRect(8 * L.k, 0, 1.4, 8 * L.k); g.restore();
      }
    }
    /* fireflies at night */
    if (sky.amb < 0.4) add(g, function () { for (var i = 0; i < 14; i++) { var fx = (hash(i * 6.1) * L.W + Math.sin(S.time * 0.5 + i) * 18) % L.W, fy = L.gTop - hash(i * 2.2) * L.H * 0.4 + Math.sin(S.time * 0.9 + i * 2) * 6; glow(g, fx, fy, 6, [255, 230, 140], 0.5 * (0.4 + 0.6 * Math.abs(Math.sin(S.time * 1.3 + i)))); } });
    if (S.celebrate) drawFinale(g, L, S, spec);
    drawHud(g, L, S, spec, pl, p);
    /* vignette */
    var vg = g.createRadialGradient(L.W / 2, L.H * 0.62, L.H * 0.5, L.W / 2, L.H * 0.62, L.W * 0.62);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,' + (0.1 + 0.3 * (1 - sky.amb)) + ')');
    g.fillStyle = vg; g.fillRect(0, 0, L.W, L.H);
  }

  /* ---------- compile + register ---------- */
  Career.compile = function (spec) {
    var pl = plan(spec);
    return { id: spec.id, label: spec.name, beats: pl.beats, career: spec, draw: function (g, S) { drawFrame(spec, g, S); } };
  };

  function thumb(spec) {
    var pl = plan(spec), SK = K.SKY, c = function (a) { return 'rgb(' + a.map(Math.round).join(',') + ')'; }, a0 = SK.day, parts = [];
    parts.push('<defs><linearGradient id="cg' + spec.id.length + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c(a0.top) + '"/><stop offset=".8" stop-color="' + c(a0.low) + '"/></linearGradient></defs><rect width="240" height="104" fill="url(#cg' + spec.id.length + ')"/>');
    parts.push('<rect y="92" width="240" height="12" fill="#3a3646"/>');
    var n = pl.segs.length;
    pl.segs.forEach(function (sg, i) {
      var x = 18 + (i + 0.5) / n * 204, h = sg.m.kind === 'job' ? 36 + (i * 13) % 22 : sg.m.kind === 'college' ? 30 : 24, w = sg.m.kind === 'job' ? 14 : 20, cl = sg.m.kind === 'job' ? EMP[Math.floor(hashStr(sg.m.org || sg.m.label)) % EMP.length] : [214, 130, 100];
      parts.push('<rect x="' + (x - w / 2) + '" y="' + (92 - h) + '" width="' + w + '" height="' + h + '" fill="' + c(cl) + '"/><rect x="' + (x - 2) + '" y="' + (92 - h + 5) + '" width="4" height="4" fill="#ffd982"/>');
    });
    parts.push('<g transform="translate(' + (30 + 140 * 0.5) + ' 96)"><rect x="-4" y="-22" width="8" height="22" fill="#3a4a78"/><rect x="-5" y="-40" width="10" height="20" fill="' + spec.person.shirt + '"/><circle cy="-47" r="6" fill="' + spec.person.skin + '"/></g>');
    return '<svg viewBox="0 0 240 104" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' + parts.join('') + '</svg>';
  }
  Career.thumb = thumb;

  Career.register = function (raw, opts) {
    var v = Schema.validate(raw);
    if (!v.ok) { if (global.console) console.warn('[career] "' + (raw && raw.id) + '" is not valid:\n - ' + v.errors.join('\n - ')); return null; }
    var spec = v.spec, tpl = Career.compile(spec);
    FUSE.Story.register(tpl);
    Career.specs[spec.id] = spec;
    if (!(opts && opts.standalone) && FUSE.scenes && FUSE.propDefs) {
      var key = 'c' + spec.id.replace(/-/g, '');
      FUSE.art = FUSE.art || {}; FUSE.art[key] = thumb(spec);
      FUSE.propDefs['story-' + spec.id] = {
        label: spec.name, base: key, scale: 1, widthRatio: 2.3, anchor: { x: 0.5, y: 0.5 }, action: 'charge', launch: false, story: spec.id,
        copy: { run: tpl.beats[0].caption, action: tpl.beats[Math.min(1, tpl.beats.length - 1)].caption, warn: tpl.beats[tpl.beats.length - 1].caption, launch: spec.finale.word || 'Today' }
      };
      FUSE.scenes.push({
        id: spec.id, name: spec.name, group: 'stories', blurb: spec.tagline || tpl.beats[0].caption,
        backdrop: 'day', prop: 'story-' + spec.id, propX: 0.7, hero: { kind: 'kid' }, action: 'charge',
        finale: { type: 'story', palette: 'amber', word: spec.finale.word, note: spec.finale.note },
        timing: { lightStart: 0.35, fuseBurn: 0.75, finaleAt: spec.finale.at }
      });
    }
    return tpl;
  };
})(window);
