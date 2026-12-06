// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-275c7487
/* =========================================================================
   vertical.js — page-huggers that live on the SIDE of the page.
   A thin strip hugs the right (or left) edge, full height. A character comes
   down as you scroll; at the end it sets your product pictures free.
   Kinds: monkey (rope + bag under the tree), chute (parachute + crate),
   spider (silk thread + web).
   Driven by Stage: configure() on build, update(p) on every progress change,
   celebrate() when the finale starts, reset() when it is undone.
   ========================================================================= */
(function (global) {
  'use strict';
  var FUSE = global.FUSE = global.FUSE || {};
  var U = FUSE.util;

  /* ---------- art ------------------------------------------------------- */

  var MONKEY = '' +
  '<svg class="vm" viewBox="0 0 100 132" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
    '<defs><linearGradient id="vm-fur" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a06a35"/><stop offset="1" stop-color="#744720"/></linearGradient></defs>' +
    '<g class="vm-tail"><path d="M60 92q30 2 26-30q-2-12 8-16" fill="none" stroke="#744720" stroke-width="7" stroke-linecap="round"/></g>' +
    '<g class="vm-legs" stroke="#8f5d2e" stroke-width="10" stroke-linecap="round" fill="none">' +
      '<path class="vm-leg-l" d="M42 94q-6 14-4 26"/><path class="vm-leg-r" d="M58 94q6 14 4 26"/></g>' +
    '<g class="vm-feet" fill="#e4bf8f"><ellipse class="vm-leg-l" cx="37" cy="123" rx="8" ry="5"/><ellipse class="vm-leg-r" cx="63" cy="123" rx="8" ry="5"/></g>' +
    '<g class="vm-arm vm-arm-l"><path d="M35 62Q22 38 47 14" fill="none" stroke="#8f5d2e" stroke-width="9" stroke-linecap="round"/><circle cx="47" cy="13" r="6" fill="#e4bf8f"/></g>' +
    '<g class="vm-arm vm-arm-r"><path d="M65 62Q78 38 53 14" fill="none" stroke="#8f5d2e" stroke-width="9" stroke-linecap="round"/><circle cx="53" cy="13" r="6" fill="#e4bf8f"/></g>' +
    '<g class="vm-body"><ellipse cx="50" cy="76" rx="21" ry="25" fill="#8f5d2e"/><ellipse cx="50" cy="80" rx="12.5" ry="16" fill="#ecd0a4"/></g>' +
    '<g class="vm-head">' +
      '<circle cx="31" cy="42" r="7.5" fill="#8d5a2c"/><circle cx="31" cy="42" r="4" fill="#e4bf8f"/>' +
      '<circle cx="69" cy="42" r="7.5" fill="#8d5a2c"/><circle cx="69" cy="42" r="4" fill="#e4bf8f"/>' +
      '<circle cx="50" cy="40" r="19" fill="#8f5d2e"/>' +
      '<path d="M50 33c-5-6-17-2-15 8 1 9 8 15 15 15s14-6 15-15c2-10-10-14-15-8z" fill="#ecd0a4"/>' +
      '<g class="vm-eyes"><ellipse cx="43.5" cy="41" rx="2.6" ry="3.2" fill="#1d1410"/><ellipse cx="56.5" cy="41" rx="2.6" ry="3.2" fill="#1d1410"/>' +
      '<circle cx="44.4" cy="39.8" r=".9" fill="#fff"/><circle cx="57.4" cy="39.8" r=".9" fill="#fff"/></g>' +
      '<ellipse cx="47.6" cy="48" rx="1" ry="1.2" fill="#8d5a2c"/><ellipse cx="52.4" cy="48" rx="1" ry="1.2" fill="#8d5a2c"/>' +
      '<path class="vm-smile" d="M43 52q7 6 14 0" fill="none" stroke="#6b3f1d" stroke-width="1.8" stroke-linecap="round"/>' +
    '</g>' +
  '</svg>';

  var BAG = '' +
  '<svg class="vbag" viewBox="0 0 70 80" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
    '<defs><linearGradient id="vb-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d8b277"/><stop offset="1" stop-color="#a97f44"/></linearGradient></defs>' +
    '<ellipse cx="35" cy="76" rx="29" ry="4.5" fill="#000" opacity=".28"/>' +
    '<path d="M10 74C2 54 6 36 18 26l34 0c12 10 16 28 8 48-8 5-42 5-50 0z" fill="#c49a5c"/>' +
    '<path d="M16 50q8 5 16 0t16 0M14 62q10 5 20 0t20 0" fill="none" stroke="#8b6532" stroke-width="1.4" opacity=".6"/>' +
    '<g class="vbag-mouth"><path d="M16 26q4-12 10-10l-2-8 8 6 8-6-2 8q8-2 12 10z" fill="#c29a5c"/>' +
    '<ellipse cx="35" cy="26" rx="19" ry="5" fill="#4a3216"/></g>' +
    '<path d="M18 28q17 8 34 0" fill="none" stroke="#7a5a2a" stroke-width="3" stroke-linecap="round"/>' +
    '<text x="35" y="58" text-anchor="middle" font-size="15" font-family="Georgia,serif" font-weight="700" fill="#6c4a1f" opacity=".75">★</text>' +
  '</svg>';

  var BRANCH = '' +
  '<svg class="vbranch" viewBox="0 0 200 80" preserveAspectRatio="xMaxYMin meet" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
    '<path d="M210 8L210 40 120 32 52 24q-10-1-12-8 0-8 12-6l70 8 90 2z" fill="#6b4524"/>' +
    '<path d="M210 30l-90-6-70-6" fill="none" stroke="#8a5b30" stroke-width="3" opacity=".6"/>' +
    '<g fill="#2f7a3f"><circle cx="38" cy="16" r="15"/><circle cx="60" cy="8" r="14"/><circle cx="84" cy="16" r="15"/><circle cx="110" cy="6" r="13"/><circle cx="140" cy="14" r="15"/><circle cx="170" cy="8" r="14"/></g>' +
    '<g fill="#3f9a52"><circle cx="48" cy="12" r="10"/><circle cx="96" cy="10" r="10"/><circle cx="128" cy="8" r="9"/><circle cx="158" cy="12" r="10"/></g>' +
    '<g fill="#58b96b" opacity=".8"><circle cx="40" cy="12" r="5"/><circle cx="102" cy="6" r="5"/><circle cx="152" cy="8" r="5"/></g>' +
  '</svg>';

  var CHUTE = '' +
  '<svg class="vc" viewBox="0 0 120 150" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
    '<g class="vc-canopy">' +
      '<path d="M6 56C10 12 110 12 114 56z" fill="#ff5d8f"/>' +
      '<path d="M6 56C14 24 38 14 60 14L48 56z" fill="#ffd166"/><path d="M60 14C84 14 106 24 114 56L72 56z" fill="#ffd166"/>' +
      '<path d="M48 56L60 14 72 56z" fill="#7ae7ff"/>' +
      '<path d="M6 56q9 9 18 0t18 0 18 0 18 0 18 0 18 0" fill="#ff5d8f"/>' +
      '<path d="M6 56C10 12 110 12 114 56" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="2"/>' +
    '</g>' +
    '<g class="vc-strings" stroke="rgba(255,255,255,.75)" stroke-width="1.2"><path d="M8 58L56 104M30 62L58 104M60 56L60 102M90 62L62 104M112 58L64 104"/></g>' +
    '<g class="vc-kid">' +
      '<path class="vc-leg-l" d="M56 128q-3 10-1 18" stroke="#2b3a67" stroke-width="7" stroke-linecap="round" fill="none"/>' +
      '<path class="vc-leg-r" d="M64 128q3 10 1 18" stroke="#2b3a67" stroke-width="7" stroke-linecap="round" fill="none"/>' +
      '<rect x="50" y="106" width="20" height="26" rx="8" fill="#ff8a3d"/>' +
      '<path d="M52 110L58 104M68 110L62 104" stroke="#f5c9a0" stroke-width="5" stroke-linecap="round"/>' +
      '<circle cx="60" cy="97" r="10" fill="#f5c9a0"/><path d="M50 95q10-14 20 0z" fill="#2b2f45"/>' +
      '<circle cx="56.5" cy="98" r="1.4" fill="#1d1410"/><circle cx="63.5" cy="98" r="1.4" fill="#1d1410"/><path d="M56 102q4 3 8 0" fill="none" stroke="#a5532c" stroke-width="1.3" stroke-linecap="round"/>' +
    '</g>' +
  '</svg>';

  var CRATE = '' +
  '<svg class="vcrate" viewBox="0 0 84 78" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
    '<ellipse cx="42" cy="74" rx="36" ry="4.5" fill="#000" opacity=".28"/>' +
    '<rect x="6" y="28" width="72" height="44" rx="4" fill="#c88b4a"/>' +
    '<path d="M6 40h72M6 56h72" stroke="#9c6630" stroke-width="2"/>' +
    '<path d="M6 28l30 44M78 28L48 72" stroke="#a9733a" stroke-width="3" opacity=".55"/>' +
    '<rect x="38" y="28" width="8" height="44" fill="#ff5d8f"/>' +
    '<g class="vcrate-lid"><rect x="2" y="18" width="80" height="14" rx="3" fill="#dba35e"/><rect x="38" y="18" width="8" height="14" fill="#ff5d8f"/>' +
    '<path d="M42 18q-14-14-22-6 6 10 22 6zM42 18q14-14 22-6-6 10-22 6z" fill="#ff5d8f"/></g>' +
  '</svg>';

  var SPIDER = '' +
  '<svg class="vs" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
    '<g class="vs-legs" fill="none" stroke="#2a2236" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">' +
      '<path class="vs-l1" d="M36 52L14 36L6 52"/><path class="vs-l2" d="M35 60L10 58L6 74"/><path class="vs-l3" d="M36 68L14 80L12 94"/><path class="vs-l4" d="M40 74L28 90L30 98"/>' +
      '<path class="vs-r1" d="M64 52L86 36L94 52"/><path class="vs-r2" d="M65 60L90 58L94 74"/><path class="vs-r3" d="M64 68L86 80L88 94"/><path class="vs-r4" d="M60 74L72 90L70 98"/></g>' +
    '<ellipse cx="50" cy="66" rx="19" ry="20" fill="#3a2f4e"/><path d="M50 52v28M40 58q10 8 20 0M38 68q12 8 24 0" fill="none" stroke="#ff5d8f" stroke-width="2.4" stroke-linecap="round" opacity=".85"/>' +
    '<circle cx="50" cy="40" r="15" fill="#3a2f4e"/>' +
    '<circle cx="43" cy="38" r="6.4" fill="#fff"/><circle cx="57" cy="38" r="6.4" fill="#fff"/>' +
    '<circle class="vs-pupil" cx="44" cy="39" r="3.1" fill="#1d1410"/><circle class="vs-pupil" cx="58" cy="39" r="3.1" fill="#1d1410"/>' +
    '<path d="M43 49q7 6 14 0" fill="none" stroke="#f6f1e7" stroke-width="2" stroke-linecap="round"/>' +
  '</svg>';

  var WEB = '' +
  '<svg class="vweb" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
    '<g stroke="rgba(246,241,231,.62)" stroke-width="1.2" fill="none">' +
      '<path d="M120 0L0 120M120 0L18 120M120 0L0 70M120 0L70 120M120 0L0 25M120 0L112 120"/>' +
      '<path d="M120 22Q74 22 22 120M120 46Q80 46 46 120M120 70Q92 70 70 120M120 94Q104 94 94 120"/>' +
      '<path d="M98 0Q40 30 0 98M72 0Q34 24 0 74M46 0Q22 16 0 46" opacity=".7"/>' +
    '</g></svg>';

  var CLOUD = '<svg class="vcloud" viewBox="0 0 90 40" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M14 36q-12 0-12-9t11-9q2-14 18-14 12 0 16 10 4-4 11-3 14 2 14 14t-12 11z" fill="#fff" opacity=".13"/></svg>';

  FUSE.art = FUSE.art || {};
  FUSE.art.vmonkey = '<svg viewBox="0 0 100 132" aria-hidden="true">' + MONKEY.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '') + '</svg>';
  FUSE.art.vchute = CHUTE;
  FUSE.art.vspider = SPIDER;

  /* ---------- kind table ------------------------------------------------ */

  var KINDS = {
    monkey: {
      art: MONKEY, trunk: true, branch: true, rope: true, bag: BAG, srcCls: 'vbag-wrap',
      ratio: 1.32, hang: 0.1, land: 'throw'
    },
    chute: {
      art: CHUTE, clouds: true, bag: CRATE, srcCls: 'vcrate-wrap',
      ratio: 1.25, hang: 0, land: 'pop'
    },
    spider: {
      art: SPIDER, trunk: true, branch: true, rope: true, web: true, bag: '', srcCls: 'vweb-src',
      ratio: 1, hang: 0.12, land: 'web'
    }
  };

  /* ---------- controller ------------------------------------------------ */

  var el = null, kind = null, cfg = null, stageRef = null;
  var H = 0, VW = 0, aw = 72, ah = 95, gH = 26;
  var movingTimer = 0, lastP = 0, landed = false, throwTimers = [], layer = null, hopTimer = 0;

  function mq(q) { return global.matchMedia && global.matchMedia(q).matches; }
  function reduced() { return mq('(prefers-reduced-motion: reduce)'); }

  function unmount() {
    clearTimeout(movingTimer);
    clearThrow();
    if (el && el.parentNode) el.parentNode.removeChild(el);
    el = null; kind = null; stageRef = null;
    document.documentElement.classList.remove('has-vhug');
  }

  function configure(stage) {
    var c = stage.config;
    var def = FUSE.propDefs[c.prop] || {};
    cfg = c;
    unmount();
    stage.vertical = !!def.vertical;
    stage.root.classList.toggle('is-vertical', !!def.vertical);
    if (!def.vertical) return;
    var k = KINDS[def.vertical];
    if (!k) return;
    kind = def.vertical; stageRef = stage;
    landed = false;

    el = document.createElement('aside');
    el.className = 'vhug';
    el.setAttribute('aria-hidden', 'true');
    el.setAttribute('data-kind', kind);
    el.setAttribute('data-side', c.character && c.character.flip ? 'left' : 'right');
    el.setAttribute('data-state', 'climb');
    var K = KINDS[kind];
    el.innerHTML =
      '<div class="vhug__in">' +
        (K.clouds ? '<div class="vhug__clouds">' + CLOUD + CLOUD + CLOUD + '</div>' : '') +
        (K.trunk ? '<div class="vhug__trunk"><i class="vhug__knot"></i><i class="vhug__knot vhug__knot--b"></i></div>' : '') +
        (K.branch ? '<div class="vhug__branch">' + BRANCH + '</div>' : '') +
        '<div class="vhug__ground"><i></i><i></i><i></i></div>' +
        (K.rope ? '<div class="vhug__rope" data-rope></div>' : '') +
        (K.web ? '<div class="vhug__web">' + WEB + '</div>' : '') +
        '<div class="vhug__src ' + K.srcCls + '" data-src>' + K.bag + '</div>' +
        '<div class="vhug__hero" data-hero><div class="vhug__sway" data-sway>' + K.art + '</div></div>' +
      '</div>';
    document.body.appendChild(el);
    document.documentElement.classList.add('has-vhug');
    measure();
    update(stage.progress || 0);
    el.classList.add('is-in');
  }

  function measure() {
    if (!el) return;
    var r = el.getBoundingClientRect();
    H = r.height; VW = r.width;
    var narrow = VW < 150;
    aw = kind === 'chute' ? (narrow ? 78 : 96) : kind === 'spider' ? (narrow ? 56 : 72) : (narrow ? 66 : 88);
    ah = aw * KINDS[kind].ratio;
    var g = parseFloat(getComputedStyle(el).getPropertyValue('--gh')) || 26;
    gH = g;
    el.style.setProperty('--aw', aw + 'px');
    el.style.setProperty('--ah', ah + 'px');
  }

  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

  function update(p) {
    if (!el || !kind) return;
    if (!H) measure();
    var t = cfg.timing;
    var end = Math.max(0.5, t.finaleAt - 0.03);
    var d = U.clamp((p - 0.015) / (end - 0.015), 0, 1);
    var e = d * 0.85 + ease(d) * 0.15;

    var top = kind === 'chute' ? 14 : 46;
    var floor = H - gH - ah * (kind === 'chute' ? 0.98 : kind === 'spider' ? 0.78 : 0.97) + (kind === 'monkey' ? 5 : 0);
    var y = U.lerp(top, Math.max(top, floor), e);
    var ropeX = VW * (kind === 'chute' ? 0.42 : kind === 'spider' ? 0.4 : 0.36);
    var x = ropeX;
    var tilt = 0;

    if (kind === 'chute') {
      x = VW * 0.42 + Math.sin(d * 11) * Math.min(26, VW * 0.14) * (1 - d * 0.7);
      tilt = Math.cos(d * 11) * 7 * (1 - d * 0.7);
    }

    if (landed) { x = landedX(); }
    var hero = el.querySelector('[data-hero]');
    hero.style.transform = 'translate(' + (x - aw / 2).toFixed(1) + 'px,' + (landed ? landedY() : y).toFixed(1) + 'px)';
    var sway = el.querySelector('[data-sway]');
    sway.style.setProperty('--tilt', tilt.toFixed(2) + 'deg');

    var rope = el.querySelector('[data-rope]');
    if (rope) {
      var rt = 26;
      var gripY = (landed ? landedRopeEnd : y + ah * KINDS[kind].hang);
      rope.style.left = ropeX + 'px';
      rope.style.height = Math.max(0, gripY - rt).toFixed(1) + 'px';
      if (kind === 'monkey') rope.classList.toggle('is-loose', landed);
    }

    if (Math.abs(p - lastP) > 0.0002 && !landed) {
      el.classList.add('is-moving');
      clearTimeout(movingTimer);
      movingTimer = setTimeout(function () { if (el) el.classList.remove('is-moving'); }, 260);
    }
    lastP = p;
  }

  var landedRopeEnd = 0;
  function landedX() {
    if (kind === 'spider') return VW * 0.4;
    var ctr = kind === 'chute' ? VW * 0.3 : VW * 0.2;
    return Math.max(aw * 0.5, ctr);
  }
  function landedY() {
    return H - gH - ah * (kind === 'chute' ? 0.98 : kind === 'spider' ? 0.74 : 0.97) + 4;
  }

  function celebrate() {
    if (!el || landed) return;
    var hero = el.querySelector('[data-hero]');
    landedRopeEnd = parseFloat(el.querySelector('[data-rope]') ? el.querySelector('[data-rope]').style.height : 0) + 26;
    landed = true;
    el.classList.remove('is-moving');
    el.classList.add('is-landed');
    el.setAttribute('data-state', KINDS[kind].land);
    hero.classList.add('is-settling');
    update(lastP);
  }

  function clearThrow() {
    throwTimers.forEach(clearTimeout);
    throwTimers = [];
    clearTimeout(hopTimer);
    if (layer && layer.parentNode) layer.parentNode.removeChild(layer);
    layer = null;
  }

  function reset() {
    if (!el) { clearThrow(); return; }
    landed = false;
    clearThrow();
    el.classList.remove('is-landed', 'is-open');
    el.setAttribute('data-state', 'climb');
    var hero = el.querySelector('[data-hero]');
    hero.classList.remove('is-settling');
    update(lastP);
  }

  function srcPoint() {
    var s = el && el.querySelector('[data-src]');
    if (!s) return { x: global.innerWidth - 80, y: global.innerHeight - 90 };
    var r = s.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height * (kind === 'spider' ? 0.5 : 0.22), r: r };
  }

  /* ---------- the throw (finale type "throw") ---------------------------- */

  function later(fn, ms) { var id = setTimeout(fn, ms); throwTimers.push(id); }

  function playThrow(ctx) {
    if (!el) return { stop: function () {} };
    clearThrow();
    if (!landed) celebrate();
    var f = (ctx.config && ctx.config.finale) || {};
    var list = FUSE.products.list();
    var vw = global.innerWidth, vh = global.innerHeight;
    var rect = el.getBoundingClientRect();
    var leftSide = el.getAttribute('data-side') === 'left';
    var dir = leftSide ? 1 : -1;
    var tile = Math.round(U.clamp(vh * 0.115, 52, 84));
    var n = vw < 420 ? 4 : vw < 640 ? 5 : 7;
    var step = tile * 0.9;
    var groundY = rect.bottom - gH + 8;
    var sp = srcPoint();

    layer = document.createElement('div');
    layer.className = 'vt-layer';
    layer.style.setProperty('--tile', tile + 'px');
    document.body.appendChild(layer);

    var edge = leftSide ? rect.right : rect.left;
    var items = [];
    for (var i = 0; i < n; i++) {
      var item = list[i % list.length];
      var node = document.createElement('div');
      node.className = 'vt-item';
      node.innerHTML = FUSE.products.tile(item, 'ptile');
      node.style.width = tile + 'px';
      node.style.height = tile + 'px';
      layer.appendChild(node);
      var tx = edge + dir * (6 + tile / 2 + i * step);
      var rot = ((i % 2) ? 1 : -1) * (3 + (i * 7) % 6);
      var lift = (i % 3 === 1) ? tile * 0.1 : 0;
      node.style.transform = 'translate(' + (sp.x - tile / 2) + 'px,' + (sp.y - tile / 2) + 'px) scale(.2)';
      node.style.opacity = '0';
      items.push({ node: node, tx: tx, rot: rot, lift: lift });
    }

    var bn = null;
    if (f.word || f.note) {
      bn = document.createElement('div');
      bn.className = 'vt-banner';
      var midX = edge + dir * (6 + tile / 2 + ((n - 1) * step) / 2);
      bn.style.left = Math.max(150, Math.min(vw - 150, midX)) + 'px';
      bn.style.top = (groundY - tile - 78) + 'px';
      bn.innerHTML = (f.word ? '<strong>' + U.esc(f.word) + '</strong>' : '') + (f.note ? '<span>' + U.esc(f.note) + '</span>' : '');
      layer.appendChild(bn);
    }

    var gap = reduced() ? 60 : 300;
    var openDelay = reduced() ? 0 : 520;
    later(function () { el.classList.add('is-open'); }, 120);

    items.forEach(function (it, idx) {
      var t0 = openDelay + idx * gap;
      later(function () {
        el.setAttribute('data-state', idx % 2 ? 'throw-b' : 'throw-a');
        el.classList.remove('is-pulse'); void el.offsetWidth; el.classList.add('is-pulse');
        var sx = sp.x - tile / 2, sy = sp.y - tile / 2;
        var ex = it.tx - tile / 2, ey = groundY - tile - it.lift;
        var dist = Math.abs(ex - sx);
        var peak = Math.min(sy, ey) - (70 + dist * 0.2);
        var mx = (sx + ex) / 2;
        var n0 = it.node;
        n0.style.opacity = '1';
        if (n0.animate && !reduced()) {
          var a = n0.animate([
            { transform: 'translate(' + sx + 'px,' + sy + 'px) scale(.25) rotate(0deg)', offset: 0, easing: 'cubic-bezier(.2,.75,.4,1)' },
            { transform: 'translate(' + mx + 'px,' + peak + 'px) scale(1.04) rotate(' + (it.rot * 3) + 'deg)', offset: 0.5, easing: 'cubic-bezier(.5,0,.85,.55)' },
            { transform: 'translate(' + ex + 'px,' + ey + 'px) scale(1) rotate(' + it.rot + 'deg)', offset: 1 }
          ], { duration: 720 + dist * 1.1, fill: 'forwards' });
          a.onfinish = function () {
            n0.style.transform = 'translate(' + ex + 'px,' + ey + 'px) rotate(' + it.rot + 'deg)';
            n0.classList.add('is-landed');
          };
        } else {
          n0.style.transform = 'translate(' + ex + 'px,' + ey + 'px) rotate(' + it.rot + 'deg)';
          n0.classList.add('is-landed');
        }
      }, t0);
    });

    var total = openDelay + (n - 1) * gap + 720 + (edge ? Math.abs(items[n - 1].tx - sp.x) * 1.1 : 0);
    if (bn) later(function () { bn.classList.add('is-on'); }, openDelay + gap * 2);
    later(function () { el.setAttribute('data-state', KINDS[kind].land); }, total + 120);
    later(function () { if (ctx.done) ctx.done(); }, total + 700);

    return { stop: clearThrow };
  }

  global.addEventListener('resize', function () {
    if (!el) return;
    measure();
    update(lastP);
  });

  FUSE.Vertical = {
    configure: configure, update: update, celebrate: celebrate, reset: reset,
    playThrow: playThrow, srcPoint: srcPoint, active: function () { return !!el; }
  };

  /* register the finale with the shared registry (finale-extras.js) */
  FUSE.finaleTypes = FUSE.finaleTypes || ['fireworks', 'confetti', 'bubbles', 'stars'];
  if (FUSE.finaleTypes.indexOf('throw') < 0) FUSE.finaleTypes.push('throw');
  FUSE.labels = FUSE.labels || { actions: {}, finales: {} };
  FUSE.labels.finales.throw = '🛍 Throw the pictures';
  FUSE.labels.actions.slide = FUSE.labels.actions.slide || 'Slide down';
  if (FUSE.Extras && FUSE.Extras.register) FUSE.Extras.register('throw', playThrow);
  else (FUSE._extraQueue = FUSE._extraQueue || []).push(['throw', playThrow]);
})(window);

/* ---------- props + scenes ---------------------------------------------- */
(function (FUSE) {
  'use strict';
  var P = FUSE.propDefs, S = FUSE.scenes;
  var T = { lightStart: 0.5, fuseBurn: 0.8, finaleAt: 0.965 };
  function vp(label, base, vertical, copy) {
    return { label: label, base: base, scale: 1, widthRatio: 1, anchor: { x: 0.5, y: 0.5 }, action: 'charge', launch: false, vertical: vertical, copy: copy };
  }
  P.monkey = vp('Monkey on a rope', 'vmonkey', 'monkey', { run: 'Monkey on the way down', action: 'Hand over hand', warn: 'Nearly at the tree', launch: 'Bag’s open!' });
  P.chute = vp('Parachute drop', 'vchute', 'chute', { run: 'Drifting down', action: 'Catching the breeze', warn: 'Coming in to land', launch: 'Crate’s open!' });
  P.spider = vp('Spider on a thread', 'vspider', 'spider', { run: 'Spinning down', action: 'Lowering slowly', warn: 'Almost at the web', launch: 'Web’s full!' });

  S.push({
    id: 'monkey', name: 'Monkey Drop', edge: true,
    blurb: 'Slides down a rope along the page edge. At the tree, out of the bag come your product pictures.',
    backdrop: 'meadow', prop: 'monkey', propX: 0.7, hero: { kind: 'kid' }, action: 'charge',
    finale: { type: 'throw', palette: 'amber', word: 'Fresh from the jungle', note: 'Shake the tree, see what falls out' },
    timing: T
  });
  S.push({
    id: 'chute', name: 'Parachute Drop', edge: true,
    blurb: 'A skydiver drifts down the side of the page and lands beside a crate that bursts open with your pictures.',
    backdrop: 'meadow', prop: 'chute', propX: 0.7, hero: { kind: 'kid' }, action: 'charge',
    finale: { type: 'throw', palette: 'candy', word: 'Special delivery', note: 'Dropped in just for you' },
    timing: T
  });
  S.push({
    id: 'spider', name: 'Spider Web', edge: true,
    blurb: 'Lowers itself on a silk thread down to its web, then flicks your product pictures out of it.',
    backdrop: 'night', prop: 'spider', propX: 0.7, hero: { kind: 'kid' }, action: 'charge',
    finale: { type: 'throw', palette: 'ice', word: 'Caught something good', note: 'Fresh in the web' },
    timing: T
  });
})(window.FUSE);
