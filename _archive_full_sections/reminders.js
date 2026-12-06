// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-a65e7745
/* =========================================================================
   reminders.js — recurring reminder widget
   - schedule: every N minutes or hours, first fire after one interval
   - shows as a floating card: title, text, and an optional GIF or image
   - can be hidden (stays scheduled) or closed (dismissed until next fire)
   - config lives in localStorage; export/import JSON for other machines
   ========================================================================= */
(function (global) {
  'use strict';

  var S = global.FUSE.Story;
  var KEY = 'fuse.reminders.v1';
  var store = S.store(KEY);

  var DEFAULTS = {
    enabled: true,
    title: 'Time for a stretch',
    text: 'Look away from the screen, roll your shoulders, drink some water.',
    every: 60,          /* number */
    unit: 'min',        /* 'min' | 'hour' */
    media: '',          /* data URL of a GIF or image, '' for none */
    mediaKind: '',      /* 'gif' | 'image' | '' */
    position: 'br',     /* br | bl | tr | tl */
    hidden: false,
    nextAt: 0,          /* epoch ms of next fire */
    dismissedAt: 0
  };

  function intervalMs(cfg) {
    var n = Math.max(1, Math.round(+cfg.every || 1));
    return n * (cfg.unit === 'hour' ? 3600000 : 60000);
  }

  function load() {
    var saved = store.load(null) || {};
    var cfg = {};
    Object.keys(DEFAULTS).forEach(function (k) { cfg[k] = saved[k] !== undefined ? saved[k] : DEFAULTS[k]; });
    if (!cfg.nextAt) cfg.nextAt = Date.now() + intervalMs(cfg);
    return cfg;
  }

  /* read a GIF as-is: canvas would keep only the first frame */
  function readMedia(file) {
    return new Promise(function (resolve, reject) {
      if (!file) return reject(new Error('No file'));
      if (file.type === 'image/gif') {
        if (file.size > 1.5 * 1024 * 1024) return reject(new Error('GIF over 1.5 MB — try a smaller one'));
        var r = new FileReader();
        r.onerror = reject;
        r.onload = function () { resolve({ data: String(r.result), kind: 'gif' }); };
        r.readAsDataURL(file);
      } else {
        S.readImage(file, { max: 480 }).then(function (data) {
          resolve({ data: data, kind: 'image' });
        }, reject);
      }
    });
  }

  function Reminders(root) {
    this.root = root;
    this.cfg = load();
    this.timer = null;
    this.render();
    this.start();
  }

  Reminders.prototype = {
    save: function (next) {
      this.cfg = Object.assign({}, this.cfg, next || {});
      return store.save(this.cfg);
    },

    /* the widget itself: shown when enabled and not hidden */
    render: function () {
      var c = this.cfg;
      this.root.className = 'rem rem--' + c.position + (c.enabled ? '' : ' is-off') + (c.hidden ? ' is-hidden' : '');
      this.root.setAttribute('aria-live', 'polite');
      var media = c.media
        ? '<img class="rem__media" src="' + S.esc(c.media) + '" alt="" />'
        : '';
      this.root.innerHTML =
        '<div class="rem__card" role="status">' +
          '<div class="rem__bar">' +
            '<span class="rem__tag">Reminder</span>' +
            '<div class="rem__actions">' +
              '<button type="button" class="rem__btn" data-act="hide" aria-label="Hide reminder">Hide</button>' +
              '<button type="button" class="rem__btn" data-act="close" aria-label="Close reminder">✕</button>' +
            '</div>' +
          '</div>' +
          media +
          '<strong class="rem__title">' + S.esc(c.title) + '</strong>' +
          '<p class="rem__text">' + S.esc(c.text) + '</p>' +
        '</div>' +
        '<button type="button" class="rem__pill" data-act="show" aria-label="Show reminder">🔔 Reminder</button>';
    },

    start: function () {
      var self = this;
      if (this.timer) clearInterval(this.timer);
      this.timer = setInterval(function () { self.tick(); }, 15000);
      this.tick();
    },

    tick: function () {
      var c = this.cfg;
      if (!c.enabled) return;
      var now = Date.now();
      if (now < c.nextAt) return;
      /* show, then schedule the next fire; a missed window fires once, not repeatedly */
      this.show();
      this.save({ nextAt: now + intervalMs(c), dismissedAt: 0 });
    },

    show: function () {
      this.root.classList.remove('is-off-screen');
      this.save({ hidden: false });
      this.root.classList.remove('is-hidden');
      this.root.classList.add('is-on');
    },

    hide: function () {
      this.save({ hidden: true });
      this.root.classList.add('is-hidden');
    },

    close: function () {
      /* closing dismisses this fire; the next one still comes on schedule */
      this.save({ dismissedAt: Date.now(), hidden: false });
      this.root.classList.remove('is-on');
      this.root.classList.add('is-off-screen');
    },

    /* apply new settings from the builder tab */
    update: function (next) {
      this.save(next);
      if (!next.nextAt) this.save({ nextAt: Date.now() + intervalMs(this.cfg) });
      this.render();
      this.root.classList.add('is-on');
    },

    exportJSON: function () {
      var out = {};
      Object.keys(DEFAULTS).forEach(function (k) { out[k] = this.cfg[k]; }, this);
      return JSON.stringify(out, null, 2);
    },

    importJSON: function (text) {
      var data = JSON.parse(text);
      var clean = {};
      Object.keys(DEFAULTS).forEach(function (k) {
        if (data[k] !== undefined) clean[k] = data[k];
      });
      clean.nextAt = Date.now() + intervalMs(Object.assign({}, DEFAULTS, clean));
      this.update(clean);
    }
  };

  global.FUSE = global.FUSE || {};
  global.FUSE.Reminders = Reminders;
  global.FUSE.reminderDefaults = DEFAULTS;
  global.FUSE.readReminderMedia = readMedia;
  global.FUSE.intervalMs = intervalMs;
})(window);
