// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-7255d961
/* =========================================================================
   fuse-util.js — small shared helpers
   clamp / lerp / easing, HTML escaping, a never-throwing localStorage
   wrapper, and an image reader that downsizes uploads.
   ========================================================================= */
(function (global) {
  'use strict';

  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function easeIn(t) { return t * t * t; }
  function easeInOut(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* read an image file, scale the longest side down, return a data URL.
     alpha:true keeps PNG transparency (props); otherwise JPEG (backgrounds, photos). */
  function readImage(file, opts) {
    opts = opts || {};
    var max = opts.max || 640;
    return new Promise(function (resolve, reject) {
      if (!file || String(file.type).indexOf('image/') !== 0) return reject(new Error('Not an image'));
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
          canvas.getContext('2d').drawImage(img, 0, 0, w, h);
          resolve(opts.alpha ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.84));
        };
        img.src = String(reader.result);
      };
      reader.readAsDataURL(file);
    });
  }

  /* read a file untouched (used for animated GIFs, which a canvas would flatten) */
  function readRaw(file) {
    return new Promise(function (resolve, reject) {
      var r = new FileReader();
      r.onerror = reject;
      r.onload = function () { resolve(String(r.result)); };
      r.readAsDataURL(file);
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

  function clone(v) { return JSON.parse(JSON.stringify(v)); }

  global.FUSE = global.FUSE || {};
  global.FUSE.util = {
    clamp: clamp, lerp: lerp, easeOut: easeOut, easeIn: easeIn, easeInOut: easeInOut,
    esc: esc, readImage: readImage, readRaw: readRaw, store: store, clone: clone
  };
})(window);
