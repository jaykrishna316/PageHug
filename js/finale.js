// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-90b901aa
/* =========================================================================
   finale.js — the full-page payoff
   fireworks: rocket flight -> airburst -> shell show
   confetti:  cannons -> confetti rain
   bubbles:   deep-sea bubble storm
   stars:     star bursts and a twinkling sky
   ========================================================================= */
(function (global) {
  'use strict';

  var FUSE = global.FUSE;

  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }

  var FLIGHT = 820;
  var OPEN_DELAY = 320;
  var WORD_OFF = 4400;

  function Finale(opts) {
    this.layer = opts.layer;
    this.canvas = opts.canvas;
    this.word = opts.word;
    this.wordEl = opts.wordEl;
    this.rocketEl = opts.rocketEl;
    this.flashEl = opts.flashEl;
    this.footerEl = opts.footerEl;
    this.stage = opts.stage;

    this.fw = FUSE.createFireworks(this.canvas);

    this.playing = false;
    this.active = false;
    this.raf = null;
    this.config = null;
    this.type = 'fireworks';
    this.startedAt = 0;
    this.openAt = OPEN_DELAY;
    this.opened = false;
    this.burstDone = false;
    this.shellsLeft = 0;
    this.nextShell = 0;
    this.nextWave = 0;
    this.flight = null;
    this.anchor = { x: 0, y: 0 };

    this._tick = this.tick.bind(this);
    this._timeouts = [];
  }

  Finale.prototype = {

    play: function (config) {
      if (this.playing) return;
      this.config = config;
      this.type = config.finale.type || 'fireworks';
      this.active = true;
      this.playing = true;

      /* ants / card play inside the strip, drain takes over the page */
      if (global.FUSE.Extras && global.FUSE.Extras.has(this.type)) {
        var self = this;
        this.extra = this.type;
        global.FUSE.Extras.play(this.type, {
          stage: this.stage,
          config: config,
          done: function () { self.playing = false; }
        });
        return;
      }
      this.extra = null;
      this.opened = false;
      this.burstDone = false;
      this.shellsLeft = config.finale.shells;
      this.showMs = this.type === 'fireworks' ? 5600 : 6200;

      var def = FUSE.propDefs[config.prop] || {};
      this.launch = !!def.top;

      var rect = this.stage.propRect();
      this.anchor = rect
        ? { x: rect.left + rect.width / 2, y: rect.top + rect.height * 0.45 }
        : { x: global.innerWidth * 0.72, y: global.innerHeight * 0.7 };

      this.rocketEl.innerHTML = '';
      this.rocketEl.classList.remove('is-live', 'is-gone', 'is-done');
      this.layer.dataset.type = this.type;
      this.wordEl.textContent = config.finale.word || 'BOOM';
      this.word.classList.remove('is-on');
      this.footerEl.classList.remove('is-on');
      this.layer.classList.add('is-on');
      this.layer.classList.remove('is-done');
      this.layer.setAttribute('aria-hidden', 'false');

      this.fw.resize();
      this.fw.clear();

      document.body.classList.add('is-finale');
      this.startedAt = performance.now();

      if (this.launch) {
        this.prepareRocket();
        this.openAt = FLIGHT;
      } else {
        this.openAt = OPEN_DELAY;
        this.rocketEl.style.opacity = '0';
      }

      this.nextShell = this.openAt + 280;
      this.nextWave = this.openAt + 200;
      this.raf = requestAnimationFrame(this._tick);
    },

    prepareRocket: function () {
      var r = this.stage.topRect();
      if (!r) {
        var pr = this.stage.propRect();
        r = pr ? { left: pr.left, top: pr.top - pr.height * 0.7, width: pr.width * 0.5, height: pr.height * 0.7 }
               : { left: this.anchor.x - 30, top: this.anchor.y - 90, width: 60, height: 120 };
      }

      var scaleUp = Math.min(2.1, Math.max(1.35, global.innerWidth / 900));
      var w = r.width * scaleUp;
      var h = r.height * scaleUp;
      var left = r.left + r.width / 2 - w / 2;
      var top = r.top + r.height - h;

      this.rocketEl.style.display = 'block';
      this.rocketEl.style.width = w + 'px';
      this.rocketEl.style.height = h + 'px';
      this.rocketEl.style.left = left + 'px';
      this.rocketEl.style.top = top + 'px';
      this.rocketEl.style.transform = 'translate3d(0,0,0)';
      this.rocketEl.innerHTML = FUSE.art.rocket +
        '<span class="finale__flame">' + FUSE.art.flame + '</span>';
      this.rocketEl.classList.add('is-live');

      var apexX = clamp(
        r.left + r.width / 2 + rnd(-0.05, 0.07) * global.innerWidth,
        w * 0.5 + 20,
        global.innerWidth - w * 0.5 - 20
      );
      var apexY = Math.max(70, global.innerHeight * rnd(0.12, 0.2));

      this.flight = {
        x0: left, y0: top,
        x1: apexX - w / 2,
        y1: apexY - h * 0.55,
        cx: apexX,
        cy: apexY,
        w: w,
        h: h
      };
    },

    tick: function (now) {
      if (!this.playing) return;
      var t = now - this.startedAt;

      if (this.launch && !this.burstDone) {
        var f = this.flight;
        var u = clamp(t / FLIGHT, 0, 1);
        var e = easeOutCubic(u);
        var dx = (f.x1 - f.x0) * e;
        var dy = (f.y1 - f.y0) * e;
        var wobble = Math.sin(u * 12) * 4 * u;

        this.rocketEl.style.transform =
          'translate3d(' + dx.toFixed(2) + 'px,' + dy.toFixed(2) + 'px,0) rotate(' + wobble.toFixed(2) + 'deg)';

        if (u > 0.02) {
          var tx = f.x0 + dx + f.w / 2 + rnd(-4, 4);
          var ty = f.y0 + dy + f.h * 0.94 + rnd(-3, 6);
          this.fw.trail(tx, ty, Math.random() < 0.5 ? '#ffd166' : '#ff8a4d');
          if (Math.random() < 0.7) this.fw.trail(tx + rnd(-8, 8), ty + rnd(0, 10), '#ff6b35');
        }

        if (u >= 1) {
          this.burstDone = true;
          this.rocketEl.classList.remove('is-live');
          this.rocketEl.classList.add('is-gone');
          this.open(f.cx, f.cy);
        }
      } else if (!this.opened && t >= this.openAt) {
        var point = this.anchor;
        if (this.type === 'fireworks') {
          point = {
            x: clamp(this.anchor.x, global.innerWidth * 0.12, global.innerWidth * 0.88),
            y: global.innerHeight * 0.42
          };
        }
        this.open(point.x, point.y);
      }

      if (this.opened) {
        if (t > this.nextWave) {
          this.wave(t);
          this.nextWave = t + this.waveGap();
        }
        if (t > WORD_OFF && this.word.classList.contains('is-on')) {
          this.word.classList.remove('is-on');
        }
        if (t > this.showMs) {
          this.finish();
          return;
        }
      }

      this.raf = requestAnimationFrame(this._tick);
    },

    waveGap: function () {
      if (this.type === 'confetti') return rnd(150, 260);
      if (this.type === 'bubbles') return rnd(150, 280);
      if (this.type === 'stars') return rnd(260, 460);
      return rnd(320, 620);
    },

    wave: function () {
      var palette = this.config.finale.palette;
      var reduce = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var amount = reduce ? 0.5 : 1;

      if (this.type === 'fireworks') {
        if (this.shellsLeft > 0) {
          this.shellsLeft--;
          this.launchShell();
        }
        return;
      }

      if (this.type === 'confetti') {
        this.fw.shower({ palette: palette, count: Math.round(rnd(14, 24) * amount) });
        if (Math.random() < 0.28) {
          var cx = Math.random() < 0.5 ? rnd(0, global.innerWidth * 0.25) : rnd(global.innerWidth * 0.75, global.innerWidth);
          this.fw.burst(cx, global.innerHeight + 10, {
            type: 'confetti',
            palette: palette,
            count: Math.round(rnd(22, 40) * amount),
            power: rnd(0.8, 1.3)
          });
        }
        return;
      }

      if (this.type === 'bubbles') {
        this.fw.bubbleRise({ count: Math.round(rnd(9, 16) * amount) });
        if (Math.random() < 0.2) {
          this.fw.burst(rnd(0.1, 0.9) * global.innerWidth, rnd(0.3, 0.8) * global.innerHeight, {
            type: 'bubble',
            count: Math.round(rnd(10, 22) * amount),
            power: 1
          });
        }
        return;
      }

      /* stars */
      this.fw.twinkleField(Math.round(rnd(10, 18) * amount));
      if (Math.random() < 0.55) {
        this.fw.burst(rnd(0.12, 0.88) * global.innerWidth, rnd(0.14, 0.6) * global.innerHeight, {
          type: 'star',
          palette: palette,
          count: Math.round(rnd(6, 14) * amount),
          power: rnd(0.7, 1.15)
        });
      }
    },

    open: function (x, y) {
      if (this.opened) return;
      this.opened = true;
      var cfg = this.config;
      var palette = cfg.finale.palette;
      var reduce = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var amount = reduce ? 0.55 : 1;

      this.word.classList.add('is-on');
      this.flash();
      if (cfg.finale.shake && !reduce) this.shake();
      this.shock(x, y);

      if (this.type === 'fireworks') {
        this.fw.burst(x, y, {
          count: Math.round(190 * amount), power: 2.7, palette: palette, speed: 5.4
        });
        this.fw.burst(x, y, {
          count: Math.round(70 * amount), power: 1.3, palette: palette, type: 'ring', speed: 3.2
        });
        var self = this;
        this.after(function () {
          self.fw.burst(x + rnd(-70, 70), y + rnd(-40, 40), { count: 70, power: 1.1, palette: palette, type: 'willow', speed: 3 });
        }, 220);
        this.after(function () {
          self.fw.burst(x + rnd(-140, 140), y + rnd(-60, 30), { count: 60, power: 1, palette: palette, speed: 3.6 });
        }, 420);
        return;
      }

      if (this.type === 'confetti') {
        this.fw.burst(x, y, { type: 'confetti', palette: palette, count: Math.round(140 * amount), power: 1.6 });
        this.fw.burst(0, global.innerHeight + 10, { type: 'confetti', palette: palette, count: Math.round(60 * amount), power: 1.5 });
        this.fw.burst(global.innerWidth, global.innerHeight + 10, { type: 'confetti', palette: palette, count: Math.round(60 * amount), power: 1.5 });
        this.fw.shower({ palette: palette, count: 90 });
        var c = this;
        this.after(function () { c.fw.shower({ palette: palette, count: 55 }); }, 420);
        this.after(function () { c.fw.shower({ palette: palette, count: 55 }); }, 900);
        return;
      }

      if (this.type === 'bubbles') {
        this.fw.burst(x, y, { type: 'bubble', count: Math.round(90 * amount), power: 1.8 });
        this.fw.bubbleRise({ count: Math.round(72 * amount) });
        var b = this;
        this.after(function () { b.fw.bubbleRise({ count: 46 }); }, 500);
        this.after(function () { b.fw.bubbleRise({ count: 46 }); }, 1100);
        return;
      }

      /* stars */
      this.fw.burst(x, y, { type: 'star', palette: palette, count: Math.round(40 * amount), power: 2.4 });
      this.fw.twinkleField(Math.round(130 * amount));
      var s = this;
      this.after(function () {
        s.fw.burst(global.innerWidth * 0.3, global.innerHeight * 0.3, { type: 'star', palette: palette, count: 18, power: 1.6 });
        s.fw.burst(global.innerWidth * 0.72, global.innerHeight * 0.22, { type: 'star', palette: palette, count: 18, power: 1.6 });
      }, 320);
    },

    launchShell: function () {
      var vw = global.innerWidth;
      var vh = global.innerHeight;
      var x = rnd(0.09, 0.91) * vw;
      var y = rnd(0.1, 0.52) * vh;
      var types = ['sphere', 'sphere', 'ring', 'willow'];
      var type = types[(Math.random() * types.length) | 0];
      var reduce = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;

      this.fw.burst(x, y, {
        count: reduce ? 40 : 52 + Math.round(Math.random() * 42),
        power: rnd(0.85, 1.3),
        palette: this.config.finale.palette,
        type: type,
        speed: type === 'willow' ? 3.4 : 4.7
      });
    },

    finish: function () {
      this.playing = false;
      this.footerEl.classList.add('is-on');
      this.layer.classList.add('is-done');
      this.word.classList.remove('is-on');
    },

    flash: function () {
      var el = this.flashEl;
      el.classList.remove('is-on');
      void el.offsetWidth;
      el.classList.add('is-on');
    },

    shake: function () {
      var body = document.body;
      body.classList.remove('is-shaking');
      void body.offsetWidth;
      body.classList.add('is-shaking');
      var self = this;
      this.after(function () { body.classList.remove('is-shaking'); }, 700);
    },

    shock: function (x, y) {
      var ring = document.createElement('div');
      ring.className = 'finale__shock';
      ring.style.left = x + 'px';
      ring.style.top = y + 'px';
      this.layer.appendChild(ring);
      this.after(function () {
        if (ring.parentNode) ring.parentNode.removeChild(ring);
      }, 1400);
    },

    after: function (fn, ms) {
      var id = setTimeout(fn, ms);
      this._timeouts.push(id);
      return id;
    },

    isPlaying: function () { return this.playing; },
    isActive: function () { return this.active; },

    reset: function () {
      if (this.extra && global.FUSE.Extras) global.FUSE.Extras.stop();
      this.extra = null;
      this.playing = false;
      this.active = false;
      if (this.raf) cancelAnimationFrame(this.raf);
      this.raf = null;
      for (var i = 0; i < this._timeouts.length; i++) clearTimeout(this._timeouts[i]);
      this._timeouts = [];

      this.fw.clear();
      this.layer.classList.remove('is-on', 'is-done');
      this.layer.setAttribute('aria-hidden', 'true');
      this.layer.removeAttribute('data-type');
      this.word.classList.remove('is-on');
      this.footerEl.classList.remove('is-on');
      this.rocketEl.classList.remove('is-live', 'is-gone', 'is-done');
      this.rocketEl.innerHTML = '';
      this.rocketEl.removeAttribute('style');
      document.body.classList.remove('is-finale', 'is-shaking');
      this.flashEl.classList.remove('is-on');

      var rings = this.layer.querySelectorAll('.finale__shock');
      for (var j = 0; j < rings.length; j++) rings[j].remove();
    }
  };

  global.FUSE = global.FUSE || {};
  global.FUSE.Finale = Finale;
})(window);
