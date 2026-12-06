// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-ad3cb380
/* =========================================================================
   stories.js — scroll stories host + the ant hill story
   Each story is a tall section with a sticky stage. One scroll loop maps
   the section's progress (0…1) onto the story's update(p) function.
   ========================================================================= */
(function (global) {
  'use strict';

  var S = global.FUSE.Story;
  var clamp = S.clamp, lerp = S.lerp, esc = S.esc;
  var registry = [];
  var ticking = false;

  function register(sectionEl, def) {
    var entry = { el: sectionEl, def: def, p: -1, live: false };
    registry.push(entry);
    if (def.build) def.build(sectionEl, entry);
    return entry;
  }

  function frame() {
    ticking = false;
    var anyLive = false;
    registry.forEach(function (st) {
      var p = S.sectionProgress(st.el);
      var r = st.el.getBoundingClientRect();
      var live = r.top < window.innerHeight * 0.6 && r.bottom > window.innerHeight * 0.4;
      if (live) anyLive = true;
      if (live !== st.live) {
        st.live = live;
        st.el.classList.toggle('is-live', live);
      }
      if (Math.abs(p - st.p) > 0.0005) {
        st.p = p;
        st.def.update(p, st.el, st);
      }
    });
    /* the global rocket stage steps aside while a story is on screen */
    document.body.classList.toggle('story-live', anyLive);
  }

  function requestFrame() {
    if (!ticking) { ticking = true; requestAnimationFrame(frame); }
  }

  window.addEventListener('scroll', requestFrame, { passive: true });
  window.addEventListener('resize', requestFrame);
  window.addEventListener('load', requestFrame);

  /* ---------- product tiles shared by the ants and the card ---------- */

  var PRODUCT_KEY = 'fuse.products.v1';
  var productStore = S.store(PRODUCT_KEY);
  var FALLBACK = [
    { label: 'Cold brew', glyph: '🥤', tint: '#ffb347' },
    { label: 'Sneakers', glyph: '👟', tint: '#7ae7ff' },
    { label: 'Headphones', glyph: '🎧', tint: '#ff8fab' },
    { label: 'Coffee', glyph: '☕', tint: '#7cf5a5' },
    { label: 'Chocolate', glyph: '🍫', tint: '#c77dff' },
    { label: 'Skincare', glyph: '🧴', tint: '#ffd166' }
  ];

  function products() {
    var saved = productStore.load([]);
    return (Array.isArray(saved) && saved.length) ? saved : FALLBACK;
  }

  function tileStyle(item) {
    if (item.src) return 'background-image:url(' + esc(item.src) + ')';
    return 'background:linear-gradient(145deg,' + esc(item.tint) + ',#ffffff22)';
  }

  function tileInner(item) {
    return item.src ? '' : '<span class="sx-tile__glyph">' + esc(item.glyph) + '</span>';
  }

  /* ---------- the ant hill story ------------------------------------- */

  var ANT_COUNT = 12;
  var ANT_SVG =
    '<svg class="sx-ant__svg" viewBox="0 0 40 30" aria-hidden="true">' +
      '<g class="sx-ant__legs">' +
        '<path d="M14 18 L6 24 M14 18 L9 28 M18 19 L15 28 M22 19 L26 28 M26 18 L31 28 M26 18 L35 23" stroke="#1b1a14" stroke-width="1.6" stroke-linecap="round" fill="none"/>' +
      '</g>' +
      '<ellipse cx="11" cy="18" rx="6.5" ry="5" fill="#2a2418"/>' +
      '<ellipse cx="19" cy="17" rx="4.2" ry="4" fill="#3a3122"/>' +
      '<ellipse cx="27" cy="18" rx="7" ry="5.6" fill="#2a2418"/>' +
      '<circle cx="33" cy="13" r="3.2" fill="#2a2418"/>' +
      '<circle cx="34.4" cy="11.8" r="1" fill="#fff" opacity=".85"/>' +
      '<path d="M34 10 L37 6 M34.6 10 L38.4 8" stroke="#1b1a14" stroke-width="1" stroke-linecap="round"/>' +
    '</svg>';

  function buildAnts(sec) {
    var stage = sec.querySelector('[data-ants-stage]');
    var hole = sec.querySelector('[data-ants-hole]');
    var ants = sec.querySelector('[data-ants-list]');
    var hero = sec.querySelector('[data-ants-hero]');
    var list = products();
    var html = '';
    for (var i = 0; i < ANT_COUNT; i++) {
      var item = list[i % list.length];
      html += '<div class="sx-ant" data-i="' + i + '">' +
        '<div class="sx-ant__tile" style="' + tileStyle(item) + '">' + tileInner(item) + '</div>' +
        '<div class="sx-ant__stick"></div>' +
        ANT_SVG +
      '</div>';
    }
    ants.innerHTML = html;
    if (hero) hero.innerHTML = S.heroMarkup(readHero(sec), { kick: true });
    /* per-ant plan: where it leaves the hole, its arc and its place in the parade */
    sec._ants = [];
    var els = ants.querySelectorAll('.sx-ant');
    for (var k = 0; k < els.length; k++) {
      var slot = (k + 0.5) / ANT_COUNT;
      sec._ants.push({
        el: els[k],
        start: 0.46 + k * 0.022 + (k % 3) * 0.006,
        arcY: 8 + (k % 4) * 6,
        slotX: 6 + slot * 88,
        slotY: 80,
        spin: (k % 2 ? 1 : -1) * (6 + (k % 3) * 4)
      });
    }
    sec._hole = hole;
    sec._stage = stage;
    sec._hero = hero;
    sec._caption = sec.querySelector('[data-ants-caption]');
    sec._parade = sec.querySelector('[data-ants-parade]');
  }

  function readHero(sec) {
    return { kind: sec.getAttribute('data-hero') || 'kid', emoji: '🐕', src: '', flip: false };
  }

  function updateAnts(p, sec) {
    if (!sec._ants) return;
    var walkP = clamp(p / 0.3, 0, 1);
    var heroX = lerp(3, 46, S.easeInOut(walkP));
    var kickP = clamp((p - 0.3) / 0.12, 0, 1);
    var heroSvgX = heroX;

    var hero = sec._hero;
    var walking = p < 0.3;
    if (hero) {
      hero.style.left = heroSvgX + '%';
      hero.classList.toggle('is-walking', walking);
      hero.classList.toggle('is-kicking', p >= 0.3 && p < 0.44);
      hero.style.setProperty('--kick', kickP.toFixed(3));
    }

    /* the hole: cracks when kicked, then glows as ants pour out */
    var crack = clamp((p - 0.36) / 0.1, 0, 1);
    if (sec._hole) {
      sec._hole.style.setProperty('--crack', crack.toFixed(3));
      sec._hole.classList.toggle('is-open', p >= 0.44);
    }
    if (sec._stage) sec._stage.classList.toggle('is-shaking', p >= 0.36 && p < 0.46);

    var gather = clamp((p - 0.86) / 0.14, 0, 1);
    var antStyle = sec.getAttribute('data-ant-style') || 'arc';
    var arcMul = { arc: 1, line: 0, hop: 2.6, burst: 1.5 }[antStyle] || 1;

    for (var i = 0; i < sec._ants.length; i++) {
      var a = sec._ants[i];
      var u = clamp((p - a.start) / 0.3, 0, 1);
      var e = S.easeOut(u);
      /* hole sits at 60% across, 58% down. Arc up then down to its slot. */
      var hx = 60, hy = 58;
      var x = lerp(hx, a.slotX, e);
      var y = lerp(hy, a.slotY, e) - Math.sin(u * Math.PI) * a.arcY * arcMul;
      var x2 = lerp(x, a.slotX, gather * 0.0);
      var visible = u > 0;
      a.el.style.opacity = visible ? '1' : '0';
      a.el.style.left = x2.toFixed(2) + '%';
      a.el.style.top = y.toFixed(2) + '%';
      a.el.classList.toggle('is-walking', u > 0 && u < 1);
      var tilt = (1 - e) * a.spin + (u >= 1 ? Math.sin((p - 0.86) * 10 + i) * 2 : 0);
      a.el.style.setProperty('--tilt', tilt.toFixed(2) + 'deg');
    }

    if (sec._parade) sec._parade.classList.toggle('is-marching', p >= 0.9);

    if (sec._caption) {
      var text = p < 0.3 ? 'Walk up to the anthill'
        : p < 0.44 ? 'Kick the anthill!'
        : p < 0.86 ? 'Something is coming out…'
        : 'Your products, carried by ants';
      if (sec._caption.textContent !== text) sec._caption.textContent = text;
    }
  }

  /* re-run a story's build (after products or hero change) */
  function rebuild(id) {
    registry.forEach(function (st) {
      if (st.el.id === id && st.def.build) { st.def.build(st.el, st); st.p = -1; }
    });
    requestFrame();
  }
  function rebuildAll() {
    registry.forEach(function (st) { if (st.def.build) { st.def.build(st.el, st); st.p = -1; } });
    requestFrame();
  }

  global.FUSE = global.FUSE || {};
  global.FUSE.Stories = {
    register: register,
    products: products,
    productStore: productStore,
    tileStyle: tileStyle,
    tileInner: tileInner,
    FALLBACK: FALLBACK,
    rebuild: rebuild,
    rebuildAll: rebuildAll
  };

  function initAnts() {
    var sec = document.getElementById('story-ants');
    if (!sec) return;
    register(sec, { build: buildAnts, update: updateAnts });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initAnts);
  else initAnts();
})(window);
