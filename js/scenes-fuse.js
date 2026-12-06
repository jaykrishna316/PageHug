// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-b995056b
(function (global) {
  'use strict';
  var FUSE = global.FUSE;
  var NS = 'http://www.w3.org/2000/svg';
  var P = FUSE.propDefs;
  P.fuse = {
    label: 'Rama & Ravana',
    base: 'spark',
    scale: 0.3,
    widthRatio: 1,
    anchor: { x: 0.5, y: 0.5 },
    action: 'charge'
  };
  var S = FUSE.scenes;
  var sceneId = 'fuse';
  S.push({
    id: sceneId,
    name: 'Rama & Ravana',
    blurb: 'Rama draws his bow beside Sita. The arrow flies to Ravana on Lanka. Ravana burns and falls.',
    backdrop: 'night',
    prop: 'fuse',
    propX: 0.5,
    hero: { kind: 'kid' },
    action: 'charge',
    finale: { type: 'throw', word: 'DHARMA' },
    timing: { lightStart: 0.0, fuseBurn: 0.5, finaleAt: 0.95 }
  });
  var clamp = function(v) { return Math.min(1, Math.max(0, v)); };
  var mk = function(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  };
  var seed = 7;
  var rnd = function() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  var handleEl = null, svgEl = null, el = {}, ashes = [];
  var particles = [], fxCanvas = null, fctx = null, fxRunning = false;
  var fired = { burn: false, finale: false };
  var FX = {
    enabled: !matchMedia('(prefers-reduced-motion: reduce)').matches,
    burnBursts: 6,
    finaleBursts: 10,
    palette: ['#ffd27a', '#ff7a3d', '#f2c12e', '#ffffff'],
    rearmBurn: 0.42,
    rearmFinale: 0.90
  };
  function configure(stage) {
    handleEl = stage;
    var scenery = stage.querySelector('.scenery');
    if (!scenery) return;
    scenery.innerHTML = '';
    svgEl = mk('svg', {
      viewBox: '0 0 1200 260',
      xmlns: NS,
      style: 'display:block;width:100%;height:auto;',
      role: 'img',
      'aria-label': 'Rama and Sita with Ravana on Lanka'
    }, scenery);
    var defs = mk('defs', {}, svgEl);
    var aura = mk('radialGradient', { id: 'aura-fuse', cx: '0.5', cy: '0.5', r: '0.5' }, defs);
    mk('stop', { offset: '0', 'stop-color': '#ffd27a', 'stop-opacity': '.55' }, aura);
    mk('stop', { offset: '1', 'stop-color': '#ffd27a', 'stop-opacity': '0' }, aura);
    var sky = mk('linearGradient', { id: 'sky-fuse', x1: '0', y1: '0', x2: '0', y2: '1' }, defs);
    mk('stop', { offset: '0', 'stop-color': '#0a0f22' }, sky);
    mk('stop', { offset: '1', 'stop-color': '#05060b' }, sky);
    var sea = mk('linearGradient', { id: 'sea-fuse', x1: '0', y1: '0', x2: '0', y2: '1' }, defs);
    mk('stop', { offset: '0', 'stop-color': '#14335c' }, sea);
    mk('stop', { offset: '1', 'stop-color': '#060b18' }, sea);
    mk('path', { id: 'fl', d: 'M0 0 C-7 -10 -4 -20 0 -32 C4 -20 7 -10 0 0 Z' }, defs);
    mk('rect', { width: '1200', height: '260', fill: 'url(#sky-fuse)' }, svgEl);
    var starsG = mk('g', {}, svgEl);
    for (var i = 0; i < 110; i++) {
      mk('circle', {
        cx: (rnd() * 1200).toFixed(1),
        cy: (rnd() * 170).toFixed(1),
        r: (rnd() * 1.1 + 0.3).toFixed(2),
        fill: '#fff',
        opacity: (0.3 + rnd() * 0.6).toFixed(2)
      }, starsG);
    }
    mk('circle', { cx: '1120', cy: '44', r: '60', fill: 'url(#aura-fuse)', opacity: '0.3' }, svgEl);
    mk('circle', { cx: '1120', cy: '44', r: '18', fill: '#f3e6bf', opacity: '0.92' }, svgEl);
    mk('rect', { x: '620', y: '200', width: '580', height: '60', fill: 'url(#sea-fuse)' }, svgEl);
    el.waves = mk('path', { fill: 'none', stroke: '#2c5a8a', 'stroke-width': '1.2', opacity: '0.65' }, svgEl);
    var wd = 'M-100 214 q25 -6 50 0';
    for (var j = 0; j < 30; j++) wd += ' t50 0';
    el.waves.setAttribute('d', wd);
    mk('rect', { x: '0', y: '232', width: '640', height: '28', fill: '#181c2b' }, svgEl);
    mk('path', { d: 'M0 232 H640', stroke: '#2c3350', 'stroke-width': '1.5' }, svgEl);
    var bridgeG = mk('g', {}, svgEl);
    for (var k = 0; k < 16; k++) {
      var t = k / 15;
      var x = 640 + t * 190;
      var y = 232 - 10 * Math.sin(Math.PI * t);
      mk('rect', { x: (x - 6).toFixed(1), y: (y - 4).toFixed(1), width: '13', height: '7', rx: '2', fill: '#3b4160', stroke: '#515a80', 'stroke-width': '0.6' }, bridgeG);
    }
    mk('path', { d: 'M830 260 L830 236 Q870 214 920 204 Q960 184 1000 184 Q1050 178 1090 190 Q1150 196 1200 214 L1200 260 Z', fill: '#1d2236', stroke: '#3a4262', 'stroke-width': '1' }, svgEl);
    var palace = mk('g', { fill: '#262c45', stroke: '#3a4262', 'stroke-width': '0.8' }, svgEl);
    mk('rect', { x: '1062', y: '156', width: '26', height: '34' }, palace);
    mk('rect', { x: '1094', y: '138', width: '30', height: '52' }, palace);
    mk('path', { d: 'M1092 138 L1109 118 L1126 138 Z' }, palace);
    mk('rect', { x: '1131', y: '168', width: '22', height: '22' }, palace);
    var lights = mk('g', { fill: '#f2c12e', opacity: '0.75' }, svgEl);
    mk('rect', { x: '1070', y: '164', width: '3', height: '5' }, lights);
    mk('rect', { x: '1080', y: '164', width: '3', height: '5' }, lights);
    mk('rect', { x: '1102', y: '150', width: '3', height: '5' }, lights);
    mk('rect', { x: '1112', y: '150', width: '3', height: '5' }, lights);
    mk('rect', { x: '1102', y: '166', width: '3', height: '5' }, lights);
    mk('rect', { x: '1112', y: '166', width: '3', height: '5' }, lights);
    var sitaG = mk('g', { style: 'transform-origin: 220px 232px' }, svgEl);
    el.sitaGlow = mk('circle', { cx: '220', cy: '150', r: '90', fill: 'url(#aura-fuse)', opacity: '0' }, sitaG);
    mk('path', { d: 'M204 142 L196 186', stroke: '#e8b84a', 'stroke-width': '8', 'stroke-linecap': 'round' }, sitaG);
    mk('path', { d: 'M238 142 L254 168', stroke: '#e8b84a', 'stroke-width': '8', 'stroke-linecap': 'round' }, sitaG);
    mk('path', { d: 'M198 136 Q220 124 242 136 L252 232 L188 232 Z', fill: '#b3263b', stroke: '#f2c12e', 'stroke-width': '1.2' }, sitaG);
    mk('path', { d: 'M200 232 L206 180 M240 232 L234 180', stroke: '#f2c12e', 'stroke-width': '1', opacity: '0.7', fill: 'none' }, sitaG);
    mk('path', { d: 'M212 130 Q238 142 242 180 Q226 170 210 152 Z', fill: '#c6405a', opacity: '0.9' }, sitaG);
    mk('rect', { x: '216', y: '116', width: '8', height: '10', fill: '#e8b84a' }, sitaG);
    mk('circle', { cx: '220', cy: '106', r: '14', fill: '#e8b84a' }, sitaG);
    mk('path', { d: 'M205 104 Q220 82 235 104 Q229 94 220 94 Q211 94 205 104 Z', fill: '#1f1410' }, sitaG);
    mk('circle', { cx: '220', cy: '86', r: '7', fill: '#1f1410' }, sitaG);
    mk('circle', { cx: '220', cy: '98', r: '2', fill: '#c0392b' }, sitaG);
    mk('ellipse', { cx: '215', cy: '107', rx: '2.6', ry: '1.2', fill: '#2a1a14' }, sitaG);
    mk('ellipse', { cx: '225', cy: '107', rx: '2.6', ry: '1.2', fill: '#2a1a14' }, sitaG);
    mk('path', { d: 'M212 102 Q215 100 218 102 M222 102 Q225 100 228 102', stroke: '#2a1a14', 'stroke-width': '0.8', fill: 'none' }, sitaG);
    el.lotus = mk('g', { transform: 'translate(258 170) scale(.4)' }, sitaG);
    var lotusG = mk('g', { fill: '#f6a5c0' }, el.lotus);
    mk('circle', { cx: '0', cy: '-6', r: '6' }, lotusG);
    mk('circle', { cx: '6', cy: '-2', r: '6' }, lotusG);
    mk('circle', { cx: '4', cy: '5', r: '6' }, lotusG);
    mk('circle', { cx: '-4', cy: '5', r: '6' }, lotusG);
    mk('circle', { cx: '-6', cy: '-2', r: '6' }, lotusG);
    mk('circle', { cx: '0', cy: '0', r: '3', fill: '#fff3a0' }, el.lotus);
    var ramaG = mk('g', { style: 'transform-origin: 330px 232px' }, svgEl);
    el.ramaAura = mk('circle', { cx: '340', cy: '150', r: '130', fill: 'url(#aura-fuse)', opacity: '0.2' }, ramaG);
    mk('path', { d: 'M306 176 L356 176 L362 232 L300 232 Z', fill: '#f2c12e' }, ramaG);
    mk('path', { d: 'M322 180 L318 232 M338 180 L342 232', stroke: '#c99a1e', 'stroke-width': '1', fill: 'none' }, ramaG);
    mk('path', { d: 'M308 124 Q330 116 352 124 L356 180 L304 180 Z', fill: '#2d4a8a' }, ramaG);
    mk('path', { d: 'M314 128 Q330 124 346 128', stroke: '#6b8ee0', 'stroke-width': '1.5', fill: 'none' }, ramaG);
    mk('path', { d: 'M312 130 Q330 146 348 130', stroke: '#f2c12e', 'stroke-width': '2.5', fill: 'none' }, ramaG);
    mk('circle', { cx: '330', cy: '146', r: '3', fill: '#ff7a3d' }, ramaG);
    mk('path', { d: 'M310 130 L414 134', stroke: '#2d4a8a', 'stroke-width': '10', 'stroke-linecap': 'round' }, ramaG);
    mk('circle', { cx: '416', cy: '132', r: '5', fill: '#2d4a8a' }, ramaG);
    el.drawArm = mk('path', { d: 'M350 130 Q360 128 376 132', stroke: '#2d4a8a', 'stroke-width': '10', 'stroke-linecap': 'round', fill: 'none' }, ramaG);
    mk('circle', { cx: '330', cy: '96', r: '16', fill: '#2d4a8a' }, ramaG);
    mk('path', { d: 'M314 82 L316 60 L322 72 L330 52 L338 72 L344 60 L346 82 Z', fill: '#f2c12e' }, ramaG);
    mk('circle', { cx: '330', cy: '72', r: '2', fill: '#3fb37f' }, ramaG);
    mk('circle', { cx: '318', cy: '76', r: '1.6', fill: '#ff7a3d' }, ramaG);
    mk('circle', { cx: '342', cy: '76', r: '1.6', fill: '#ff7a3d' }, ramaG);
    mk('line', { x1: '330', y1: '86', x2: '330', y2: '90', stroke: '#f2c12e', 'stroke-width': '1.2' }, ramaG);
    mk('ellipse', { cx: '324', cy: '98', rx: '3', ry: '1.4', fill: '#fff' }, ramaG);
    mk('ellipse', { cx: '336', cy: '98', rx: '3', ry: '1.4', fill: '#fff' }, ramaG);
    mk('path', { d: 'M396 52 Q436 132 396 212', fill: 'none', stroke: '#c8a25a', 'stroke-width': '4' }, svgEl);
    mk('circle', { cx: '396', cy: '52', r: '2.5', fill: '#f2c12e' }, svgEl);
    mk('circle', { cx: '396', cy: '212', r: '2.5', fill: '#f2c12e' }, svgEl);
    el.bowstring = mk('path', { d: 'M396 52 Q396 132 396 212', fill: 'none', stroke: '#efe6d2', 'stroke-width': '1.2' }, svgEl);
    el.trail = mk('path', { d: 'M0 0 L0 0', stroke: '#ffe39a', 'stroke-width': '2.5', 'stroke-linecap': 'round', fill: 'none', opacity: '0' }, svgEl);
    el.arrow = mk('g', { transform: 'translate(376 132)', stroke: '#f2c12e', 'stroke-width': '2.5', fill: 'none', 'stroke-linecap': 'round' }, svgEl);
    mk('path', { d: 'M0 0 H96' }, el.arrow);
    mk('path', { d: 'M96 0 L86 -5 M96 0 L86 5' }, el.arrow);
    mk('path', { d: 'M0 0 L-10 -5 M0 0 L-10 5' }, el.arrow);
    el.ravRot = mk('g', { transform: 'translate(1000 184) rotate(0)' }, svgEl);
    el.ravBody = mk('g', { transform: 'scale(1.15)', fill: '#7a2a3c', stroke: '#d9a441', 'stroke-width': '0.8' }, el.ravRot);
    var headsG = mk('g', {}, el.ravBody);
    var buildHead = function(cx, cy, r, parent) {
      var g = mk('g', { class: 'head' }, parent);
      mk('circle', { cx: cx, cy: cy, r: r }, g);
      mk('path', { d: 'M' + (cx - r * 0.7) + ',' + (cy - r * 0.3) + ' L' + (cx - r * 0.5) + ',' + (cy - r * 1.6) + ' L' + cx + ',' + (cy - r) + ' L' + (cx + r * 0.5) + ',' + (cy - r * 1.6) + ' L' + (cx + r * 0.7) + ',' + (cy - r * 0.3) + ' Z', fill: '#d9a441', stroke: 'none' }, g);
      var open = mk('g', { class: 'eyes-open' }, g);
      var dead = mk('g', { class: 'eyes-dead', opacity: '0' }, g);
      [-1, 1].forEach(function(s) {
        var x = cx + s * r * 0.4, y = cy - r * 0.1;
        mk('circle', { cx: x, cy: y, r: r * 0.16, fill: '#ffd27a' }, open);
        var k = r * 0.22;
        mk('path', { d: 'M' + (x - k) + ' ' + (y - k) + ' L' + (x + k) + ' ' + (y + k) + ' M' + (x + k) + ' ' + (y - k) + ' L' + (x - k) + ' ' + (y + k), stroke: '#ffd27a', 'stroke-width': '0.9', fill: 'none' }, dead);
      });
    };
    [-32, -16, 0, 16, 32].forEach(function(x) { buildHead(x, -110, 8, headsG); });
    [-36, -18, 0, 18, 36].forEach(function(x) { buildHead(x, -88, 9, headsG); });
    mk('path', { d: 'M-8 -80 H8 V-64 H-8 Z' }, el.ravBody);
    mk('path', { d: 'M-18 -66 L18 -66 L21 -26 L-21 -26 Z' }, el.ravBody);
    mk('path', { d: 'M-22 -26 L22 -26 L26 0 L-26 0 Z', fill: '#5a1d2d' }, el.ravBody);
    mk('path', { d: 'M-14 -66 Q0 -58 14 -66', fill: 'none', stroke: '#f2c12e', 'stroke-width': '1.6' }, el.ravBody);
    mk('path', { d: 'M-16 -60 L-30 -34', stroke: '#7a2a3c', 'stroke-width': '9', 'stroke-linecap': 'round', fill: 'none' }, el.ravBody);
    mk('path', { d: 'M16 -60 L34 -92', stroke: '#7a2a3c', 'stroke-width': '9', 'stroke-linecap': 'round', fill: 'none' }, el.ravBody);
    mk('path', { d: 'M34 -92 L46 -130', stroke: '#e6e9f0', 'stroke-width': '3', 'stroke-linecap': 'round', fill: 'none' }, el.ravBody);
    mk('path', { d: 'M30 -92 L38 -94', stroke: '#f2c12e', 'stroke-width': '3', 'stroke-linecap': 'round', fill: 'none' }, el.ravBody);
    el.flames = mk('g', { style: 'opacity:0' }, el.ravBody);
    for (var f = 0; f < 22; f++) {
      var fx = -38 + rnd() * 76, fy = -132 + rnd() * 124, fs = 0.7 + rnd() * 0.8;
      var fg = mk('g', { transform: 'translate(' + fx.toFixed(1) + ' ' + fy.toFixed(1) + ') scale(' + fs.toFixed(2) + ')' }, el.flames);
      mk('use', { 'xlink:href': '#fl', href: '#fl', fill: '#ff7a3d' }, fg);
      var inner = mk('g', { transform: 'scale(.55)' }, fg);
      mk('use', { 'xlink:href': '#fl', href: '#fl', fill: '#ffd27a' }, inner);
    }
    el.smoke = mk('g', { style: 'opacity:0' }, svgEl);
    [[984, 40, 10], [1004, 30, 13], [1018, 46, 9], [994, 58, 8], [1012, 64, 7]].forEach(function(data, i) {
      mk('circle', { cx: data[0], cy: data[1], r: data[2], fill: '#6b6b6b' }, el.smoke);
    });
    el.ash = mk('g', {}, svgEl);
    ashes = [];
    for (var a = 0; a < 18; a++) {
      var ax = 980 + rnd() * 40, ay = 150 + rnd() * 30, adx = (rnd() - 0.4) * 160, ady = -rnd() * 40 + 10;
      var ac = mk('circle', { cx: ax.toFixed(1), cy: ay.toFixed(1), r: (0.8 + rnd() * 1.6).toFixed(1), fill: '#9a9aa6' }, el.ash);
      ashes.push({ c: ac, dx: adx, dy: ady });
    }
    el.sparks = mk('g', { transform: 'translate(992 132)', style: 'opacity:0' }, svgEl);
    for (var sp = 0; sp < 12; sp++) {
      var a = (sp / 12) * Math.PI * 2;
      mk('line', { x1: (Math.cos(a) * 4).toFixed(1), y1: (Math.sin(a) * 4).toFixed(1), x2: (Math.cos(a) * 18).toFixed(1), y2: (Math.sin(a) * 18).toFixed(1), stroke: sp % 2 ? '#ffd27a' : '#ff7a3d', 'stroke-width': '2', 'stroke-linecap': 'round' }, el.sparks);
    }
    var styleEl = document.createElement('style');
    styleEl.textContent = '.flick-fuse{animation:flick-fuse .7s ease-in-out infinite alternate}@keyframes flick-fuse{0%{transform:scale(1,1)}50%{transform:scale(.82,1.14)}100%{transform:scale(1,1.04)}}.puff-fuse{animation:puff-fuse 3.4s ease-out infinite}@keyframes puff-fuse{0%{transform:translateY(0)scale(.6);opacity:0}20%{opacity:.45}100%{transform:translateY(-80px)scale(1.7);opacity:0}}@media(prefers-reduced-motion:reduce){.flick-fuse,.puff-fuse{animation:none!important}}';
    document.head.appendChild(styleEl);
  }
  function update(p) {
    if (!el.bowstring) return;
    var draw = clamp(p / 0.30);
    var flight = clamp((p - 0.30) / 0.20);
    var fire = clamp((p - 0.50) / 0.15);
    var fall = clamp((p - 0.68) / 0.20);
    var bloom = clamp((p - 0.80) / 0.15);
    var sparkT = flight >= 1 ? clamp((p - 0.50) / 0.08) : 0;
    var ctrl = 396 - 40 * draw;
    el.bowstring.setAttribute('d', 'M396 52 Q' + ctrl + ' 132 396 212');
    var nock = 396 - 20 * draw;
    el.drawArm.setAttribute('d', 'M350 130 Q' + ((350 + nock) / 2).toFixed(1) + ' 124 ' + nock.toFixed(1) + ' 132');
    var tail = nock + flight * 520;
    el.arrow.setAttribute('transform', 'translate(' + tail.toFixed(1) + ' 132)');
    el.arrow.style.opacity = flight < 1 ? '1' : '0';
    var inFlight = flight > 0 && flight < 1;
    el.trail.setAttribute('d', inFlight ? 'M' + Math.max(nock, tail - 150).toFixed(1) + ' 132 L' + tail.toFixed(1) + ' 132' : 'M0 0 L0 0');
    el.trail.style.opacity = inFlight ? '0.85' : '0';
    el.ramaAura.setAttribute('opacity', (0.2 + 0.3 * draw + 0.25 * Math.sin(Math.min(flight, 1) * Math.PI) + 0.25 * fall).toFixed(3));
    el.sitaGlow.setAttribute('opacity', (0.6 * bloom).toFixed(3));
    el.lotus.setAttribute('transform', 'translate(258 170) scale(' + (0.4 + 0.6 * bloom).toFixed(3) + ')');
    el.sparks.style.opacity = flight >= 1 ? (1 - sparkT).toFixed(3) : '0';
    el.sparks.setAttribute('transform', 'translate(992 132) scale(' + (1 + sparkT * 1.2).toFixed(3) + ')');
    el.ravBody.style.filter = 'brightness(' + (1 - 0.75 * fire).toFixed(3) + ') sepia(' + (0.35 * fire).toFixed(3) + ')';
    el.ravRot.setAttribute('transform', 'translate(1000 184) rotate(' + (fall * 90).toFixed(2) + ')');
    el.flames.style.opacity = (fire * (1 - fall * 0.6)).toFixed(3);
    el.smoke.style.opacity = (fire * (1 - fall * 0.5)).toFixed(3);
    document.querySelectorAll('.eyes-open').forEach(function(g) { g.setAttribute('opacity', (1 - fall).toFixed(3)); });
    document.querySelectorAll('.eyes-dead').forEach(function(g) { g.setAttribute('opacity', fall.toFixed(3)); });
    ashes.forEach(function(a) {
      a.c.setAttribute('transform', 'translate(' + (a.dx * fall).toFixed(1) + ' ' + (a.dy * fall).toFixed(1) + ')');
      a.c.style.opacity = (fall * 0.9).toFixed(3);
    });
    checkFireworks(p);
  }
  function burst(x, y, color, count) {
    for (var i = 0; i < count; i++) {
      var a = Math.random() * Math.PI * 2, s = 1.6 + Math.random() * 4.2;
      particles.push({
        x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
        life: 1, decay: 0.007 + Math.random() * 0.012,
        r: 1 + Math.random() * 1.8,
        c: color || FX.palette[(Math.random() * FX.palette.length) | 0]
      });
    }
  }
  function volley(count) {
    if (!FX.enabled) return;
    for (var i = 0; i < count; i++) {
      (function(idx) {
        setTimeout(function() {
          var x = window.innerWidth * (0.08 + Math.random() * 0.84);
          var y = window.innerHeight * (0.06 + Math.random() * 0.5);
          burst(x, y, null, 80);
          ensureFx();
        }, idx * 260);
      })(i);
    }
  }
  function fxFrame() {
    fctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    particles = particles.filter(function(q) { return q.life > 0; });
    for (var i = 0; i < particles.length; i++) {
      var q = particles[i];
      q.vx *= 0.985; q.vy = q.vy * 0.985 + 0.05;
      q.x += q.vx; q.y += q.vy; q.life -= q.decay;
      fctx.globalAlpha = Math.max(0, q.life);
      fctx.fillStyle = q.c;
      fctx.beginPath();
      fctx.arc(q.x, q.y, q.r, 0, Math.PI * 2);
      fctx.fill();
    }
    fctx.globalAlpha = 1;
    if (particles.length) requestAnimationFrame(fxFrame);
    else fxRunning = false;
  }
  function ensureFx() {
    if (!fxRunning) { fxRunning = true; requestAnimationFrame(fxFrame); }
  }
  function checkFireworks(p) {
    if (!FX.enabled) return;
    if (p >= 0.50 && !fired.burn) { fired.burn = true; volley(FX.burnBursts); }
    if (p < FX.rearmBurn) fired.burn = false;
    if (p >= 0.98 && !fired.finale) { fired.finale = true; volley(FX.finaleBursts); }
    if (p < FX.rearmFinale) fired.finale = false;
  }
  function setupFx() {
    if (fxCanvas) return;
    fxCanvas = document.createElement('canvas');
    fxCanvas.id = 'fuse-fx';
    fxCanvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:40;';
    fxCanvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(fxCanvas);
    fctx = fxCanvas.getContext('2d');
    var d = Math.min(window.devicePixelRatio || 1, 2);
    fxCanvas.width = window.innerWidth * d;
    fxCanvas.height = window.innerHeight * d;
    fctx.setTransform(d, 0, 0, d, 0, 0);
  }
  if (window.fuseApp && window.fuseApp.apply) {
    var origApply = window.fuseApp.apply;
    window.fuseApp.apply = function(cfg) {
      console.log("[FUSE] window.fuseApp.apply called, cfg.sceneId=", cfg?.sceneId, "expected=fuse");
      var result = origApply.call(this, cfg);
      if (cfg && cfg.sceneId === sceneId) {
        var stageEl = document.querySelector('.stage');
        if (stageEl) { configure(stageEl); setupFx(); }
      }
      return result;
    };
  }
  function setupStageHook() {
    if (!window.fuseApp || !window.fuseApp.stage || !window.fuseApp.stage.apply) {
      setTimeout(setupStageHook, 50);
      return;
    }
    var origStageApply = window.fuseApp.stage.apply;
    window.fuseApp.stage.apply = function(p) {
      origStageApply.call(this, p);
      if (this.config && this.config.sceneId === sceneId) update(p);
    };
  }
  setupStageHook();
  global.FUSE.scenes.fuse = { configure: configure, update: update };
})(window);
