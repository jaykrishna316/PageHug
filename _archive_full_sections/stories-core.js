// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-00512198
/* =========================================================================
   stories-core.js — shared helpers for the scroll stories and timeline
   - clamp / easing / progress of a section through the viewport
   - image upload → downscaled data URL (keeps localStorage small)
   - a tiny store wrapper that never throws
   ========================================================================= */
(function (global) {
  'use strict';

  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function easeInOut(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* 0 → 1 while a tall section scrolls past a sticky viewport */
  function sectionProgress(el) {
    var r = el.getBoundingClientRect();
    var span = r.height - window.innerHeight;
    if (span <= 0) return 0;
    return clamp(-r.top / span, 0, 1);
  }

  /* read an image file, scale its longest side down, return a data URL.
     PNG is kept for transparency (props), JPEG for backgrounds/photos. */
  function readImage(file, opts) {
    opts = opts || {};
    var max = opts.max || 900;
    return new Promise(function (resolve, reject) {
      if (!file || file.type.indexOf('image/') !== 0) return reject(new Error('Not an image'));
      var reader = new FileReader();
      reader.onerror = reject;
      reader.onload = function () {
        var img = new Image();
        img.onerror = reject;
        img.onload = function () {
          var scale = Math.min(1, max / Math.max(img.width, img.height));
          var w = Math.max(1, Math.round(img.width * scale));
          var h = Math.max(1, Math.round(img.height * scale));
          var canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          var ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          var keepAlpha = !!opts.alpha;
          resolve(keepAlpha ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.84));
        };
        img.src = String(reader.result);
      };
      reader.readAsDataURL(file);
    });
  }

  function store(key) {
    return {
      load: function (fallback) {
        try {
          var raw = global.localStorage.getItem(key);
          return raw ? JSON.parse(raw) : fallback;
        } catch (e) { return fallback; }
      },
      save: function (value) {
        try {
          global.localStorage.setItem(key, JSON.stringify(value));
          return true;
        } catch (e) { return false; }
      }
    };
  }

  /* hero art: built-in kid rig, or an emoji for dog / man / woman, or an upload */
  var HERO_EMOJI = { dog: '🐕', man: '🧔', woman: '👩', kid: '🧒' };
  function heroMarkup(hero, opts) {
    opts = opts || {};
    var kind = hero && hero.kind || 'kid';
    if (kind === 'image' && hero.src) {
      return '<img class="sx-hero__img' + (hero.flip ? ' is-flipped' : '') + '" src="' + esc(hero.src) + '" alt="" draggable="false" />';
    }
    if (kind === 'kid' && global.FUSE && global.FUSE.art) {
      return global.FUSE.art.kid;
    }
    var glyph = HERO_EMOJI[kind] || hero.emoji || '🧒';
    return '<span class="sx-hero__emoji' + (opts.kick ? ' sx-hero__emoji--kick' : '') + '">' + esc(glyph) + '</span>';
  }

  global.FUSE = global.FUSE || {};
  global.FUSE.Story = {
    clamp: clamp,
    lerp: lerp,
    easeOut: easeOut,
    easeInOut: easeInOut,
    esc: esc,
    sectionProgress: sectionProgress,
    readImage: readImage,
    store: store,
    heroMarkup: heroMarkup,
    HERO_EMOJI: HERO_EMOJI
  };
})(window);
