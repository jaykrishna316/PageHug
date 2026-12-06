// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-7e94ebc2
/* =========================================================================
   embed-runtime.js — runs INSIDE embed.html (the iframe). The host page's
   embed.js tells it the scroll progress; this draws the scene and plays the
   finale. Messages in:  fuse:init {scene, config, products, hud, finaleText}
                         fuse:progress {p}
   Messages out:         fuse:ready {reserve}, fuse:finale {on}, fuse:top
   ========================================================================= */
(function () {
  'use strict';
  var FUSE = window.FUSE;
  var $ = function (id) { return document.getElementById(id); };
  var stage = null, finale = null, settings = null;
  var progress = 0, autoFired = false, ready = false;

  function post(msg) { try { parent.postMessage(Object.assign({ fuse: true }, msg), '*'); } catch (e) {} }

  function merge(base, over) {
    if (!over || typeof over !== 'object') return base;
    Object.keys(over).forEach(function (k) {
      if (over[k] && typeof over[k] === 'object' && !Array.isArray(over[k]) && base[k] && typeof base[k] === 'object') merge(base[k], over[k]);
      else base[k] = over[k];
    });
    return base;
  }

  function reserveHeight() {
    var r = $('stage').getBoundingClientRect();
    return stage && stage.vertical ? 0 : Math.round(r.height);
  }

  function init(msg) {
    var cfg;
    if (msg.config && msg.config.prop) cfg = msg.config;                 // a complete exported config
    else {
      var scene = FUSE.getScene(msg.scene || 'rocket') || FUSE.getScene('rocket');
      cfg = merge(FUSE.sceneToConfig(scene), msg.config || {});
    }
    settings = FUSE.normalizeConfig(cfg);
    if (settings.finale.type === 'drain') { settings.finale.type = 'card'; }   // the page takeover needs the host DOM
    if (Array.isArray(msg.products) && msg.products.length) FUSE.products.set(msg.products);

    $('stage').classList.toggle('no-hud', msg.hud === false);
    if (msg.finaleText) document.querySelector('[data-footer-text]').textContent = msg.finaleText;

    if (!stage) {
      stage = new FUSE.Stage($('stage'), { config: settings });
      finale = new FUSE.Finale({
        layer: $('finale'), canvas: $('finaleCanvas'),
        word: document.querySelector('.finale__word'), wordEl: document.querySelector('[data-finale-word]'),
        rocketEl: $('finaleRocket'), flashEl: $('finaleFlash'), footerEl: $('finaleFooter'), stage: stage
      });
    } else {
      finale.reset(); stage.reset(); stage.setConfig(settings);
    }
    autoFired = false;
    stage.setProgress(progress);
    ready = true;
    setTimeout(function () { post({ type: 'ready', reserve: reserveHeight() }); }, 60);
  }

  function setProgress(p) {
    progress = Math.max(0, Math.min(1, p));
    if (!ready) return;
    stage.setProgress(progress);
    var trigger = settings.timing.finaleAt;
    if (!autoFired && progress >= trigger && !finale.isPlaying() && !finale.isActive()) { autoFired = true; play(); }
    if (finale.isActive() && !finale.isPlaying() && progress < trigger - 0.06) {
      finale.reset(); stage.reset(); autoFired = false; post({ type: 'finale', on: false });
    }
  }

  function play() {
    stage.celebrate();
    finale.play(settings);
    post({ type: 'finale', on: true });
  }

  window.addEventListener('message', function (e) {
    var m = e.data;
    if (!m || m.fuse !== true) return;
    if (m.type === 'init') init(m);
    else if (m.type === 'progress') setProgress(m.p);
  });

  $('replayFinale').addEventListener('click', function () {
    finale.reset(); stage.reset(); stage.setProgress(progress);
    setTimeout(play, 90);
  });
  $('backTop').addEventListener('click', function () { post({ type: 'top' }); });
  window.addEventListener('fuse:reset-page', function () { post({ type: 'top' }); });

  post({ type: 'loaded' });
})();
