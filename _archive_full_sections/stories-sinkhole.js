// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-592dbc1d
/* =========================================================================
   stories-sinkhole.js — the kid opens a sinkhole and the page drains into it
   - the kid walks to the end, pulls the ground open
   - every [data-drain] block on the page is pulled toward the hole,
     nearest first, shrinking and fading as it goes
   - at the bottom: a blank page, a line of text, and a Reset button
   - scroll back up and the page refills (the drain is scroll-driven)
   ========================================================================= */
(function (global) {
  'use strict';

  var S = global.FUSE.Story;
  var clamp = S.clamp, lerp = S.lerp;

  var DRAIN_START = 0.56;   /* when the hole starts pulling */
  var DRAIN_SPAN = 0.34;    /* how long the whole page takes to go */

  function initSinkhole() {
    var sec = document.getElementById('story-sinkhole');
    if (!sec) return;
    var hole = sec.querySelector('[data-sink-hole]');
    var hero = sec.querySelector('[data-sink-hero]');
    var crack = sec.querySelector('[data-sink-crack]');
    var caption = sec.querySelector('[data-sink-caption]');
    var void_ = sec.querySelector('[data-sink-void]');
    var reset = sec.querySelector('[data-sink-reset]');
    var blocks = Array.prototype.slice.call(document.querySelectorAll('main [data-drain]'));
    var items = [];
    var sinkDoc = null;
    var resetBtn = reset;
    if (hero) hero.innerHTML = S.heroMarkup({ kind: 'kid' });

    function measure() {
      /* clear any drain so the cached positions are the real layout */
      items.forEach(function (it) { it.el.style.transform = ''; it.el.style.opacity = ''; });
      var sy = window.scrollY || window.pageYOffset || 0;
      var r = hole.getBoundingClientRect();
      sinkDoc = { x: r.left + r.width / 2 + 0, y: r.top + r.height / 2 + sy };
      items = blocks.map(function (el) {
        var b = el.getBoundingClientRect();
        return { el: el, x: b.left + b.width / 2, y: b.top + b.height / 2 + sy };
      });
      /* the hole's viewport x is fixed; y tracks scroll, so store document coords */
      var maxD = 1;
      items.forEach(function (it) {
        it.d = Math.hypot(it.x - sinkDoc.x, it.y - sinkDoc.y);
        if (it.d > maxD) maxD = it.d;
      });
      items.forEach(function (it) { it.delay = (it.d / maxD) * 0.42; });
      update(lastP);
    }

    var lastP = -1;

    function update(p) {
      lastP = p;
      if (!sinkDoc) return;
      var sy = window.scrollY || window.pageYOffset || 0;
      var hx = sinkDoc.x;
      var hy = sinkDoc.y - sy;

      /* hero walks to the hole, the ground cracks, the hole opens */
      var walk = S.easeInOut(clamp(p / 0.4, 0, 1));
      if (hero) hero.style.left = lerp(4, 70, walk) + '%';
      if (hero) hero.classList.toggle('is-pulling', p >= 0.4 && p < 0.56);
      var open = clamp((p - 0.4) / 0.16, 0, 1);
      if (crack) crack.style.setProperty('--open', open.toFixed(3));
      if (hole) hole.style.setProperty('--open', open.toFixed(3));

      /* the drain itself */
      items.forEach(function (it) {
        var local = clamp((p - DRAIN_START) / DRAIN_SPAN - it.delay, 0, 1);
        if (local <= 0) {
          if (it.el.style.transform) { it.el.style.transform = ''; it.el.style.opacity = ''; }
          return;
        }
        var e = S.easeInOut(local);
        var dx = (hx - it.x) * e;
        var dy = (hy - (it.y - sy)) * e;
        var s = 1 - 0.96 * e;
        var rot = e * (it.x < hx ? -22 : 22);
        var style = sec.getAttribute('data-drain-style') || 'vortex';
        if (style === 'straight') { rot = 0; s = 1 - 0.3 * e; }
        else if (style === 'shrink') { rot = 0; s = 1 - 0.99 * e; }
        else if (style === 'bounce') { rot = 0; dy = (hy - (it.y - sy)) * (e < 1 ? e - Math.sin(e * Math.PI) * 0.22 : 1); }
        else if (style === 'vortex') { rot = e * (it.x < hx ? -260 : 260); }
        it.el.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px) scale(' + s.toFixed(3) + ') rotate(' + rot.toFixed(1) + 'deg)';
        it.el.style.opacity = (1 - Math.pow(local, 1.6)).toFixed(3);
      });

      /* the empty page */
      var empty = p >= 0.94;
      if (void_) void_.classList.toggle('is-on', empty);

      if (caption) {
        var text = p < 0.4 ? 'Keep going. This is the end of the page.'
          : p < 0.56 ? 'Pulling the ground open…'
          : p < 0.94 ? 'Everything is going down the hole'
          : 'Nothing left on the page';
        if (caption.textContent !== text) caption.textContent = text;
      }
    }

    /* the cached doc coords are relative to the current scroll; refresh on resize */
    /* registered with the shared story host: it owns the scroll loop and the
       "story on screen" flag, so only one place ever sets it */
    global.FUSE.Stories.register(sec, {
      update: function (p) { update(p); }
    });

    var resizeT = null;
    window.addEventListener('resize', function () {
      clearTimeout(resizeT);
      resizeT = setTimeout(measure, 150);
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    window.addEventListener('load', measure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    measure();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initSinkhole);
  else initSinkhole();
})(window);
