// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-4a326da0
/* =========================================================================
   transitions.js — pick a transition for each part, then Play it.
   Play scrolls the real section through its animation (6 s), so the
   preview is exactly what a visitor sees. Scrolling by hand stops it.
   ========================================================================= */
(function (global) {
  'use strict';

  var store = global.FUSE.Story.store('fuse.transitions.v1');

  var TARGETS = {
    ants:     { id: 'story-ants',     attr: 'data-ant-style',    def: 'arc' },
    sink:     { id: 'story-sinkhole', attr: 'data-drain-style',  def: 'vortex' },
    timeline: { id: 'timelineList',   attr: 'data-reveal',       def: 'rise' }
  };

  var choice = store.load({}) || {};
  var anim = null;

  function current(key) { return choice[key] || TARGETS[key].def; }

  function apply(key) {
    var t = TARGETS[key];
    var el = document.getElementById(t.id);
    if (el) el.setAttribute(t.attr, current(key));
  }

  function stop() {
    if (anim) cancelAnimationFrame(anim);
    anim = null;
  }

  function play(el) {
    if (!el) return;
    stop();
    var top = el.getBoundingClientRect().top + window.scrollY;
    var isStory = el.classList.contains('story');
    var from = isStory ? top : top - 90;
    var to = isStory
      ? top + (el.offsetHeight - window.innerHeight)
      : top + el.offsetHeight - window.innerHeight * 0.7;
    var start = null;
    var dur = 6000;

    window.scrollTo({ top: from, behavior: 'instant' });
    anim = requestAnimationFrame(function step(now) {
      if (start === null) start = now;
      var t = Math.min(1, (now - start) / dur);
      var e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      window.scrollTo({ top: from + (to - from) * e, behavior: 'instant' });
      anim = t < 1 ? requestAnimationFrame(step) : null;
    });
  }

  function init() {
    Object.keys(TARGETS).forEach(apply);
    document.querySelectorAll('[data-tr]').forEach(function (sel) {
      sel.value = current(sel.getAttribute('data-tr'));
    });

    var section = document.getElementById('transitions');
    if (section) {
      section.addEventListener('change', function (e) {
        var key = e.target.getAttribute && e.target.getAttribute('data-tr');
        if (!key) return;
        choice[key] = e.target.value;
        store.save(choice);
        apply(key);
      });
      section.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-play]');
        if (btn) play(document.getElementById(btn.getAttribute('data-play')));
      });
    }

    /* the user taking over the scroll ends the preview */
    ['wheel', 'touchstart', 'keydown'].forEach(function (name) {
      window.addEventListener(name, stop, { passive: true });
    });
  }

  global.FUSE = global.FUSE || {};
  global.FUSE.Transitions = { play: play, apply: apply, current: current };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window);
