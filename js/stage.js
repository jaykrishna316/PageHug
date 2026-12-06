// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-314da0cc
/* =========================================================================
   stage.js — the pinned scroll stage
   - maps scroll progress onto actor keyframes
   - builds backdrop, prop, optional launchable top and hero from a config
   - drives one of three hero actions: fuse / candles / charge
   - draws the action + sparks on a 2D canvas
   ========================================================================= */
(function (global) {
  'use strict';

  var FUSE = global.FUSE;

  var TAU = Math.PI * 2;

  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeInOut(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function num(v, d) { return typeof v === 'number' && isFinite(v) ? v : d; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* shared, mutable lists: scenes-extra.js appends the newer actions and finales */
  var FINALES = FUSE.finaleTypes = FUSE.finaleTypes || ['fireworks', 'confetti', 'bubbles', 'stars'];
  var ACTIONS = FUSE.actionTypes = FUSE.actionTypes || ['fuse', 'candles', 'charge'];
  var HERO_KINDS = ['kid', 'car', 'emoji', 'image'];

  var DEFAULTS = {
    sceneId: 'pagehugg-hug',
    sceneName: 'Bottle Rocket',
    backdrop: 'yard',
    prop: 'bottle-rocket',
    propX: 0.72,
    action: 'fuse',
    copy: { run: 'Run, kid, run', action: 'Lighting the fuse', warn: 'Get back!', launch: 'Liftoff' },
    timing: { lightStart: 0.58, fuseBurn: 0.78, finaleAt: 0.965 },
    character: { kind: 'kid', emoji: '🧒', src: '', scale: 1, flip: false },
    finale: { type: 'fireworks', word: 'BOOM', shells: 9, palette: 'amber', shake: true }
  };

  function text(v, max, d) {
    return (typeof v === 'string' ? v : (d || '')).slice(0, max);
  }

  /* timeline chapters: 2–4 cells, each with text, a prop picture and its own backdrop window */
  function normalizeChapters(list) {
    if (!Array.isArray(list)) return [];
    var out = [];
    for (var i = 0; i < list.length && out.length < 4; i++) {
      var ch = list[i] || {};
      out.push({
        label: text(ch.label, 22),
        title: text(ch.title, 34),
        text: text(ch.text, 90),
        bg: text(ch.bg, 20, 'home'),
        bgSrc: typeof ch.bgSrc === 'string' ? ch.bgSrc : '',
        propSrc: typeof ch.propSrc === 'string' ? ch.propSrc : '',
        glyph: text(ch.glyph, 8),
        hero: text(ch.hero, 8)
      });
    }
    return out.length >= 2 ? out : [];
  }

  function normalize(raw) {
    raw = raw || {};
    var props = FUSE.propDefs || {};
    var backdrops = FUSE.backdropDefs || {};
    var t = raw.timing || {};
    var c = raw.character || {};
    var f = raw.finale || {};

    var prop = props[raw.prop] ? raw.prop : 'bottle-rocket';
    var def = props[prop] || DEFAULTS;
    var kind = HERO_KINDS.indexOf(c.kind) >= 0 ? c.kind : 'kid';
    var action = ACTIONS.indexOf(raw.action) >= 0 ? raw.action : def.action;

    var chapters = normalizeChapters(raw.chapters);
    if (prop === 'chapters' && !chapters.length && FUSE.chapterPresets) {
      chapters = normalizeChapters(FUSE.chapterPresets.life.chapters);
    }

    var timing = {
      lightStart: clamp(num(t.lightStart, DEFAULTS.timing.lightStart), 0.3, 0.8),
      fuseBurn: clamp(num(t.fuseBurn, DEFAULTS.timing.fuseBurn), 0.4, 0.94),
      finaleAt: clamp(num(t.finaleAt, DEFAULTS.timing.finaleAt), 0.85, 0.995)
    };
    timing.fuseBurn = clamp(timing.fuseBurn, timing.lightStart + 0.05, 0.95);
    timing.finaleAt = clamp(timing.finaleAt, timing.fuseBurn + 0.03, 0.995);

    var copy = raw.copy && typeof raw.copy === 'object'
      ? {
          run: String(raw.copy.run || DEFAULTS.copy.run).slice(0, 40),
          action: String(raw.copy.action || DEFAULTS.copy.action).slice(0, 40),
          warn: String(raw.copy.warn || DEFAULTS.copy.warn).slice(0, 40),
          launch: String(raw.copy.launch || DEFAULTS.copy.launch).slice(0, 40)
        }
      : (FUSE.copyFor ? FUSE.copyFor({ character: { kind: kind }, action: action, copy: def.copy }) : DEFAULTS.copy);

    return {
      sceneId: typeof raw.sceneId === 'string' ? raw.sceneId : 'custom',
      sceneName: (typeof raw.sceneName === 'string' && raw.sceneName.trim()) ? raw.sceneName.slice(0, 40) : 'Custom scene',
      backdrop: backdrops[raw.backdrop] ? raw.backdrop : 'yard',
      prop: prop,
      propX: clamp(num(raw.propX, DEFAULTS.propX), 0.4, 0.9),
      action: action,
      copy: copy,
      timing: timing,
      chapters: prop === 'chapters' ? chapters : [],
      journey: def.journey ? {
        store: text(raw.journey && raw.journey.store, 16),
        glyph: text(raw.journey && raw.journey.glyph, 4),
        item: text(raw.journey && raw.journey.item, 4)
      } : null,
      character: {
        kind: kind,
        emoji: typeof c.emoji === 'string' && c.emoji ? c.emoji.slice(0, 8) : '🧒',
        src: typeof c.src === 'string' ? c.src : '',
        scale: clamp(num(c.scale, 1), 0.5, 2),
        flip: !!c.flip
      },
      finale: {
        type: FINALES.indexOf(f.type) >= 0 ? f.type : 'fireworks',
        word: (typeof f.word === 'string' ? f.word : 'BOOM').slice(0, 24),
        shells: clamp(Math.round(num(f.shells, 9)), 3, 16),
        palette: ['amber', 'candy', 'ice', 'emerald'].indexOf(f.palette) >= 0 ? f.palette : 'amber',
        shake: f.shake !== false,
        note: text(f.note, 120),
        style: text(f.style, 16)
      }
    };
  }

  function defaultConfig() {
    var scene = FUSE.getScene && FUSE.getScene('pagehugg-hug');
    return scene && FUSE.sceneToConfig ? FUSE.sceneToConfig(scene) : JSON.parse(JSON.stringify(DEFAULTS));
  }

  function Stage(root, opts) {
    opts = opts || {};
    this.root = root;
    this.sceneEl = root.querySelector('[data-scene]');
    this.sceneryEl = root.querySelector('[data-scenery]');
    this.actorLayer = root.querySelector('[data-actors]');
    this.canvas = root.querySelector('[data-fx]');
    this.ctx = this.canvas.getContext('2d');
    this.phaseEl = root.querySelector('[data-phase]');
    this.pctEl = root.querySelector('[data-pct]');
    this.fillEl = root.querySelector('[data-rail-fill]');
    this.tipEl = root.querySelector('[data-rail-tip]');
    this.markEl = root.querySelector('[data-rail-mark]');

    this.config = normalize(opts.config || defaultConfig());
    this.progress = 0;
    this.particles = [];
    this.isMobile = global.innerWidth < 640;
    this.lastTime = 0;
    this.lastSmoke = 0;
    this.lastDust = 0;
    this.armed = false;
    this.launched = false;
    this.celebrating = false;
    this.raf = null;

    this.build();

    this._resize = this.resize.bind(this);
    this._loop = this.loop.bind(this);
    global.addEventListener('resize', this._resize);
    if (global.ResizeObserver) {
      new ResizeObserver(this._resize).observe(this.sceneEl);
    }
    this.resize();
    this.raf = requestAnimationFrame(this._loop);
  }

  Stage.prototype = {

    /* ---------- build ------------------------------------------------- */

    build: function () {
      var c = this.config;
      var t = c.timing;
      var def = FUSE.propDefs[c.prop] || FUSE.propDefs['bottle-rocket'];
      this.isMobile = global.innerWidth < 640;
      this.def = def;

      this.sceneEl.setAttribute('data-backdrop', c.backdrop);
      this.sceneEl.setAttribute('data-action', c.action);
      this.root.setAttribute('data-prop', c.prop);
      this.root.classList.toggle('is-mobile', this.isMobile);

      if (this.sceneryEl) {
        this.sceneryEl.innerHTML = FUSE.backdropMarkup
          ? FUSE.backdropMarkup(c.backdrop)
          : '';
      }

      /* hero runs from the left edge and stops short of the prop */
      var clearance = this.isMobile ? 0.3 : 0.18;
      var stopX = clamp(c.propX - clearance, 0.2, 0.74);
      var startX = this.isMobile ? 0.02 : 0.03;

      var ad = (FUSE.actionDefs && FUSE.actionDefs[c.action]) || {};
      var mid = ad.mid || 'light';
      this.chapterMode = c.prop === 'chapters' && c.chapters && c.chapters.length >= 2;
      this.journeyMode = !!def.journey && !!FUSE.Journey;
      this.storyMode = !!def.story && !!FUSE.Story;
      var skipProp = this.chapterMode || this.journeyMode || this.storyMode;

      if (this.chapterMode) {
        this.keyframes = this.chapterKeyframes(c.chapters.length, t.finaleAt);
        startX = this.keyframes[0].x;
      } else if (def.intro === 'wake') {
        /* the hero starts in bed, sits up, then runs for the fireplace */
        startX = this.isMobile ? 0.07 : 0.1;
        this.keyframes = [
          { at: 0, x: startX, state: 'wake' },
          { at: 0.075, x: startX, state: 'wake' },
          { at: 0.1, x: startX + 0.02, state: 'run' },
          { at: Math.max(0.2, t.lightStart - 0.1), x: stopX - 0.055, state: 'run' },
          { at: t.lightStart, x: stopX, state: mid },
          { at: t.fuseBurn, x: stopX, state: mid },
          { at: t.fuseBurn + 0.045, x: stopX - 0.1, state: ad.after || 'scared' },
          { at: 1, x: stopX - 0.1, state: ad.after || 'scared' }
        ];
      } else {
        this.keyframes = [
          { at: 0, x: startX, state: 'run' },
          { at: 0.06, x: startX + 0.07, state: 'run' },
          { at: Math.max(0.11, t.lightStart - 0.12), x: stopX - 0.055, state: 'run' },
          { at: t.lightStart, x: stopX, state: mid },
          { at: t.fuseBurn, x: stopX, state: mid },
          { at: t.fuseBurn + 0.045, x: stopX - 0.1, state: ad.after || 'scared' },
          { at: 1, x: stopX - 0.1, state: ad.after || 'scared' }
        ];
      }

      var markup = '';

      if (this.chapterMode) markup += this.chaptersMarkup(c.chapters);
      if (this.journeyMode) markup += FUSE.Journey.markup(c, this.isMobile);
      if (this.storyMode) markup += FUSE.Story.markup(c, this.isMobile);

      /* ---------- prop ------------------------------------------------ */
      var scale = def.scale || 1;
      var propH = 'calc(var(--prop-h) * ' + scale + ')';
      var propW = 'calc(var(--prop-h) * ' + (scale * (def.widthRatio || 1)) + ')';
      var art = FUSE.art && FUSE.art[def.base];

      if (!skipProp) markup += '<div class="actor actor--prop" data-actor="prop" data-prop="' + c.prop + '"' +
        ' style="--x:' + c.propX + ';--h:' + propH + ';--w:' + propW + '">' +
        '<div class="actor__motion">' +
          '<div class="actor__body">' + (art || '') + '</div>';

      if (def.flames && !skipProp) {
        for (var fi = 0; fi < def.flames.length; fi++) {
          var fl = def.flames[fi];
          markup += '<span class="prop-flame" data-flame="' + fi + '"' +
            ' style="left:' + (fl.x * 100).toFixed(2) + '%;top:' + (fl.y * 100).toFixed(2) + '%"></span>';
        }
      }

      if (!skipProp) markup += '<span class="anchor" data-anchor="prop"' +
        ' style="left:' + (def.anchor.x * 100) + '%;top:' + (def.anchor.y * 100) + '%"></span>' +
        '</div></div>';

      /* ---------- launchable top ------------------------------------- */
      if (def.top) {
        var topScale = scale * (def.topScale || 0.72);
        var topH = 'calc(var(--prop-h) * ' + topScale + ')';
        var topW = 'calc(var(--prop-h) * ' + (topScale * 0.5) + ')';
        var topBottom = 'calc(var(--ground) + var(--prop-h) * ' + (scale * (def.topOffset || 0.74)) + ')';
        markup += '<div class="actor actor--top" data-actor="top" data-top="' + def.top + '"' +
          ' style="--x:' + c.propX + ';--h:' + topH + ';--w:' + topW + ';bottom:' + topBottom + '">' +
          '<div class="actor__motion">' +
            '<div class="actor__body">' + (FUSE.art[def.top] || '') + '</div>' +
            '<div class="top-flame" data-top-flame>' + (FUSE.art.flame || '') + '</div>' +
            '<span class="anchor" data-anchor="nozzle" style="left:50%;top:88%"></span>' +
          '</div></div>';
      }

      /* ---------- hero ------------------------------------------------ */
      var inner;
      var extra = '';
      if (c.character.kind === 'kid' || c.character.kind === 'car') {
        inner = FUSE.art[c.character.kind] || FUSE.art.kid;
        extra = ' actor--hero--' + c.character.kind;
      } else if (c.character.kind === 'image' && c.character.src) {
        inner = '<img class="actor__img" src="' + esc(c.character.src) + '" alt="" draggable="false" />';
      } else {
        inner = '<span class="actor__emoji">' + esc(c.character.emoji) + '</span>';
      }
      if (c.character.kind === 'emoji' || c.character.kind === 'image') {
        inner = '<div class="actor__char' + (c.character.flip ? ' is-flipped' : '') + '">' + inner + '</div>';
      }

      var hand = c.character.kind === 'car' ? { x: 92, y: 64 }
        : c.character.kind === 'kid' ? { x: 94, y: 57 }
        : { x: 88, y: 55 };

      markup += '<div class="actor actor--hero' + extra + '" data-actor="hero" data-state="run"' +
        ' style="--x:' + startX + ';--char-scale:' + c.character.scale + '">' +
        '<div class="actor__motion">' +
          '<div class="actor__body' + (c.character.kind === 'kid' || c.character.kind === 'car' ? '' : ' actor__body--custom') + '">' + inner + '</div>' +
          '<span class="anchor" data-anchor="hand"' +
            ' style="left:' + hand.x + '%;top:' + hand.y + '%"></span>' +
        '</div></div>';

      this.actorLayer.innerHTML = markup;

      this.heroEl = this.actorLayer.querySelector('[data-actor="hero"]');
      this.propEl = this.actorLayer.querySelector('[data-actor="prop"]');
      this.topEl = this.actorLayer.querySelector('[data-actor="top"]');
      this.flameEl = this.actorLayer.querySelector('[data-top-flame]');
      this.flameEls = this.actorLayer.querySelectorAll('[data-flame]');

      if (this.markEl) this.markEl.style.left = (t.finaleAt * 100) + '%';

      this.armed = false;
      this.celebrating = false;
      this.launched = false;
      this.particles.length = 0;
      this.apply(this.progress, true);
      this.resize();
      if (FUSE.Vertical) FUSE.Vertical.configure(this);
    },

    setConfig: function (cfg) {
      this.config = normalize(cfg);
      this.build();
    },

    /* ---------- timeline chapters ------------------------------------- */

    chapterKeyframes: function (n, finaleAt) {
      var total = Math.max(0.5, finaleAt - 0.015);
      var slot = total / n;
      var walk = slot * 0.34;
      var xs = [];
      for (var i = 0; i < n; i++) xs.push((i + (this.isMobile ? 0.3 : 0.24)) / n);
      var kfs = [{ at: 0, x: xs[0], state: 'wave' }];
      for (var k = 0; k < n; k++) {
        if (k < n - 1) {
          kfs.push({ at: (k + 1) * slot - walk, x: xs[k], state: 'run' });
          kfs.push({ at: (k + 1) * slot, x: xs[k + 1], state: 'wave' });
        } else {
          kfs.push({ at: Math.min(0.99, k * slot + 0.02 + walk * 0.4), x: xs[k], state: 'wave' });
          kfs.push({ at: 1, x: xs[k], state: 'wave' });
        }
      }
      /* keep strictly increasing, in case the finale sits very early */
      for (var j = 1; j < kfs.length; j++) if (kfs[j].at <= kfs[j - 1].at) kfs[j].at = kfs[j - 1].at + 0.0005;
      this.chapterSlot = slot;
      return kfs;
    },

    chaptersMarkup: function (list) {
      var n = list.length;
      var html = '<div class="chapters" data-chapters style="--n:' + n + '">';
      for (var i = 0; i < n; i++) {
        var ch = list[i];
        var bg = ch.bgSrc
          ? 'background-image:url(' + esc(ch.bgSrc) + ')'
          : (FUSE.windowBg ? 'background-image:' + FUSE.windowBg(ch.bg) : '');
        var prop = ch.propSrc
          ? '<img class="chapter__img" src="' + esc(ch.propSrc) + '" alt="" draggable="false" />'
          : '<span class="chapter__glyph">' + esc(ch.glyph || '⭐') + '</span>';
        html += '<div class="chapter" data-chapter="' + i + '" data-bg="' + esc(ch.bg) + '">' +
          '<div class="chapter__window' + (ch.bgSrc ? ' has-photo' : '') + '" style="' + bg + '"><i class="chapter__shade"></i></div>' +
          '<div class="chapter__text">' +
            (ch.label ? '<span class="chapter__label">' + esc(ch.label) + '</span>' : '') +
            (ch.title ? '<strong class="chapter__title">' + esc(ch.title) + '</strong>' : '') +
            (ch.text ? '<span class="chapter__copy">' + esc(ch.text) + '</span>' : '') +
          '</div>' +
          '<div class="chapter__prop">' + prop + '</div>' +
        '</div>';
      }
      return html + '</div>';
    },

    updateChapters: function (p) {
      if (!this.chapterMode) return;
      var list = this.config.chapters;
      var idx = clamp(Math.floor(p / (this.chapterSlot || 1)), 0, list.length - 1);
      if (p >= this.config.timing.finaleAt) idx = list.length - 1;
      if (idx !== this.chapterIdx || !this.chapterEls) {
        this.chapterIdx = idx;
        this.chapterEls = this.actorLayer.querySelectorAll('[data-chapter]');
        for (var i = 0; i < this.chapterEls.length; i++) {
          this.chapterEls[i].classList.toggle('is-active', i === idx);
          this.chapterEls[i].classList.toggle('is-past', i < idx);
        }
        var g = list[idx].hero;
        var em = this.heroEl && this.heroEl.querySelector('.actor__emoji');
        if (em && g && em.textContent !== g) em.textContent = g;
      }
    },

    /* ---------- progress ---------------------------------------------- */

    setProgress: function (p) {
      this.progress = clamp(p, 0, 1);
      this.apply(this.progress);
    },

    apply: function (p) {
      var c = this.config;
      var t = c.timing;
      if (!this.heroEl) return;

      /* hero keyframes */
      var kfs = this.keyframes;
      var i = 0;
      while (i < kfs.length - 2 && kfs[i + 1].at <= p) i++;
      var a = kfs[i], b = kfs[Math.min(i + 1, kfs.length - 1)];
      var span = Math.max(1e-4, b.at - a.at);
      var u = easeInOut(clamp((p - a.at) / span, 0, 1));
      var x = lerp(a.x, b.x, u);
      var state = a.state;
      if (this.celebrating) state = 'cheer';

      this.heroEl.style.setProperty('--x', x.toFixed(5));
      if (state !== this.heroEl.getAttribute('data-state')) {
        this.heroEl.setAttribute('data-state', state);
      }

      /* action progress */
      var burn = this.chapterMode ? 0 : clamp((p - t.lightStart) / Math.max(0.02, t.fuseBurn - t.lightStart), 0, 1);
      this.burn = burn;
      var armed = burn >= 1;

      if (armed !== this.armed) {
        this.armed = armed;
        if (this.topEl) this.topEl.classList.toggle('is-armed', armed);
        if (this.flameEl) this.flameEl.classList.toggle('is-lit', armed);
        if (this.propEl) this.propEl.classList.toggle('is-armed', armed);
        this.root.classList.toggle('is-armed', armed);
      }

      if (this.topEl) this.topEl.classList.toggle('is-hot', burn > 0.45);
      if (this.propEl) {
        this.propEl.classList.toggle('is-hot', burn > 0.45);
        this.propEl.classList.toggle('is-charging', burn > 0 && burn < 1);
      }
      this.root.style.setProperty('--burn', burn.toFixed(3));

      /* candles light one by one */
      if (this.flameEls && this.flameEls.length) {
        var lit = burn <= 0 ? 0 : Math.ceil(burn * this.flameEls.length);
        for (var f = 0; f < this.flameEls.length; f++) {
          this.flameEls[f].classList.toggle('is-on', f < lit);
        }
        if (this.propEl) this.propEl.classList.toggle('is-lit', lit >= this.flameEls.length);
      }

      this.updateChapters(p);
      if (this.journeyMode) FUSE.Journey.update(this, p);
      if (this.storyMode) this.storyCaption = FUSE.Story.update(this, p);
      if (this.vertical && FUSE.Vertical) FUSE.Vertical.update(p);

      /* hud */
      this.root.style.setProperty('--p', p.toFixed(4));
      if (this.fillEl) this.fillEl.style.width = (p * 100).toFixed(2) + '%';
      if (this.pctEl) this.pctEl.textContent = Math.round(p * 100) + '%';
      if (this.phaseEl) {
        var copy = c.copy || {};
        var phase = copy.run || 'Run, kid, run';
        if (this.chapterMode) {
          var cur = c.chapters[this.chapterIdx || 0] || {};
          phase = p >= t.finaleAt ? (copy.launch || 'And so on…')
            : [cur.label, cur.title].filter(Boolean).join(' · ') || phase;
        } else if (p >= t.finaleAt) phase = copy.launch || 'Here we go!';
        else if (p >= t.fuseBurn) phase = copy.warn || 'Stand back';
        else if (p >= t.lightStart) phase = copy.action || 'Lighting it up';
        this.phaseEl.textContent = phase;
        this.phaseEl.classList.toggle('is-alight', !this.chapterMode && p >= t.lightStart);
      }
      this.root.classList.toggle('is-warn', !this.chapterMode && !this.storyMode && p >= t.fuseBurn && p < t.finaleAt);
      if (this.storyMode && this.phaseEl) {
        var sCopy = c.copy || {};
        var sText = p >= t.finaleAt ? (sCopy.launch || this.storyCaption) : (this.storyCaption || sCopy.run);
        if (this.phaseEl.textContent !== sText) this.phaseEl.textContent = sText;
        this.phaseEl.classList.remove('is-alight');
      }
    },

    /* ---------- geometry ---------------------------------------------- */

    anchorPos: function (actor, name) {
      var el = this.actorLayer.querySelector('[data-actor="' + actor + '"] [data-anchor="' + name + '"]');
      if (!el) return null;
      var r = el.getBoundingClientRect();
      var s = this.sceneEl.getBoundingClientRect();
      return { x: r.left + r.width / 2 - s.left, y: r.top + r.height / 2 - s.top };
    },

    propPoint: function () {
      var a = this.anchorPos('prop', 'prop');
      if (a) return a;
      var s = this.sceneEl.getBoundingClientRect();
      return { x: s.width * this.config.propX, y: s.height * 0.55 };
    },

    propRect: function () {
      return this.propEl ? this.propEl.getBoundingClientRect() : null;
    },

    topRect: function () {
      return this.topEl ? this.topEl.getBoundingClientRect() : null;
    },

    rocketRect: function () {
      return this.topRect() || this.propRect();
    },

    heroRect: function () {
      return this.heroEl ? this.heroEl.getBoundingClientRect() : null;
    },

    sceneRect: function () {
      return this.sceneEl.getBoundingClientRect();
    },

    /* ---------- celebration ------------------------------------------- */

    celebrate: function () {
      if (this.celebrating) return;
      this.celebrating = true;
      this.launched = true;

      if (this.vertical && FUSE.Vertical) FUSE.Vertical.celebrate();
      if (this.heroEl) this.heroEl.setAttribute('data-state', 'cheer');
      if (this.topEl) this.topEl.classList.add('is-launched');
      if (this.propEl) this.propEl.classList.add('is-fired');
      this.sceneEl.classList.add('is-igniting');
      var self = this;
      setTimeout(function () { self.sceneEl.classList.remove('is-igniting'); }, 820);

      var target = this.propPoint();
      var top = this.anchorPos('top', 'nozzle');
      var origin = top || target;
      var warm = this.config.action === 'fuse';
      var energy = this.config.action === 'charge';
      var custom = FUSE.actionDefs && FUSE.actionDefs[this.config.action];

      if (custom && custom.celebrate) {
        custom.celebrate(this, target);
      } else if (origin && !this.storyMode) {
        for (var i = 0; i < 54; i++) {
          var ang = -Math.PI / 2 + (Math.random() - 0.5) * (warm ? 1.9 : 2.6);
          var sp = 1.4 + Math.random() * 5.6;
          this.spawn({
            kind: 'spark',
            x: origin.x + (Math.random() - 0.5) * 14,
            y: origin.y,
            vx: Math.cos(ang) * sp,
            vy: Math.sin(ang) * sp,
            life: 600 + Math.random() * 800,
            size: 1.4 + Math.random() * 2.2,
            color: energy
              ? (Math.random() < 0.5 ? '#7ae7ff' : '#c9f7ff')
              : (Math.random() < 0.5 ? '#ffd166' : '#ff7a4d'),
            grav: 0.05
          });
        }
        for (var j = 0; j < 14; j++) {
          this.spawn({
            kind: 'smoke',
            x: origin.x + (Math.random() - 0.5) * 30,
            y: origin.y + (Math.random() - 0.5) * 12,
            vx: (Math.random() - 0.5) * 0.8,
            vy: -0.3 - Math.random() * 1,
            life: 1200 + Math.random() * 1200,
            size: 8 + Math.random() * 16,
            color: energy ? '150,220,240' : '210,200,190',
            grav: -0.006
          });
        }
      }

      if (this.config.action === 'candles' && target) {
        for (var k = 0; k < 26; k++) {
          this.spawn({
            kind: 'confetti',
            x: target.x + (Math.random() - 0.5) * 60,
            y: target.y - Math.random() * 40,
            vx: (Math.random() - 0.5) * 5,
            vy: -2 - Math.random() * 4,
            life: 1400 + Math.random() * 900,
            size: 3 + Math.random() * 3,
            color: ['#ff5d8f', '#ffd166', '#7ae7ff', '#c77dff', '#7cf5a5'][k % 5],
            grav: 0.12,
            spin: (Math.random() - 0.5) * 0.3
          });
        }
      }
    },

    reset: function () {
      this.celebrating = false;
      this.launched = false;
      this.armed = false;
      this.particles.length = 0;
      this.burn = 0;
      if (this.vertical && FUSE.Vertical) FUSE.Vertical.reset();
      if (this.heroEl) this.heroEl.setAttribute('data-state', 'idle');
      if (this.topEl) this.topEl.classList.remove('is-armed', 'is-hot', 'is-launched');
      if (this.propEl) this.propEl.classList.remove('is-armed', 'is-hot', 'is-charging', 'is-fired', 'is-lit');
      if (this.flameEl) this.flameEl.classList.remove('is-lit');
      if (this.flameEls) {
        for (var i = 0; i < this.flameEls.length; i++) this.flameEls[i].classList.remove('is-on');
      }
      this.sceneEl.classList.remove('is-igniting');
      this.root.classList.remove('is-armed', 'is-warn');
      this.clearCanvas();
      this.apply(this.progress);
    },

    /* ---------- canvas ------------------------------------------------- */

    resize: function () {
      var rect = this.sceneEl.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      var dpr = Math.min(2, global.devicePixelRatio || 1);
      this.canvas.width = Math.round(rect.width * dpr);
      this.canvas.height = Math.round(rect.height * dpr);
      this.canvas.style.width = rect.width + 'px';
      this.canvas.style.height = rect.height + 'px';
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.w = rect.width;
      this.h = rect.height;
      var mobile = global.innerWidth < 640;
      if (mobile !== this.isMobile) this.build();
    },

    clearCanvas: function () {
      this.ctx.clearRect(0, 0, this.w || 0, this.h || 0);
    },

    spawn: function (p) {
      if (this.particles.length > 360) this.particles.shift();
      p.maxLife = p.life;
      p.px = p.x; p.py = p.y;
      p.seed = Math.random() * TAU;
      p.drag = p.kind === 'smoke' || p.kind === 'dust' ? 0.985 : 0.975;
      this.particles.push(p);
    },

    /* ---------- render loop -------------------------------------------- */

    loop: function (now) {
      var dt = Math.min(64, now - (this.lastTime || now));
      this.lastTime = now;
      var p = this.progress;
      var t = this.config.timing;

      var actionVisible = !this.chapterMode && !this.journeyMode && !this.storyMode && p > t.lightStart - 0.04 && p < t.finaleAt + 0.03 && !this.launched;
      var needs = this.particles.length > 0 || actionVisible;

      if (needs) {
        this.clearCanvas();
        if (actionVisible) this.drawAction(now);
        this.drawParticles(dt);
      }

      /* keep the action alive while the page waits at the bottom */
      if (this.armed && !this.storyMode && !this.celebrating && now - this.lastSmoke > 130) {
        this.lastSmoke = now;
        var a = this.anchorPos('top', 'nozzle') || this.propPoint();
        if (a) {
          this.spawn({
            kind: 'smoke',
            x: a.x + (Math.random() - 0.5) * 8,
            y: a.y,
            vx: (Math.random() - 0.5) * 0.25,
            vy: -0.22 - Math.random() * 0.4,
            life: 900 + Math.random() * 800,
            size: 5 + Math.random() * 7,
            color: this.config.action === 'charge' ? '150,220,240' : '200,190,180',
            grav: -0.004
          });
          this.spawn({
            kind: 'spark',
            x: a.x, y: a.y,
            vx: (Math.random() - 0.5) * 0.9,
            vy: -0.4 - Math.random() * 1.3,
            life: 380 + Math.random() * 300,
            size: 1 + Math.random() * 1.5,
            color: this.config.action === 'charge' ? '#7ae7ff' : '#ffd166',
            grav: 0.02
          });
        }
      }

      /* running dust */
      if (!this.celebrating && p < t.lightStart && this.heroEl &&
          this.heroEl.getAttribute('data-state') === 'run' && now - this.lastDust > 70) {
        this.lastDust = now;
        var hr = this.heroRect();
        var sr = this.sceneEl.getBoundingClientRect();
        if (hr) {
          this.spawn({
            kind: 'dust',
            x: hr.left - sr.left + hr.width * 0.35,
            y: hr.bottom - sr.top - 4,
            vx: -0.6 - Math.random() * 1.2,
            vy: -0.15 - Math.random() * 0.5,
            life: 420 + Math.random() * 300,
            size: 2 + Math.random() * 3,
            color: '190,190,205',
            grav: 0.002
          });
        }
      }

      this.raf = requestAnimationFrame(this._loop);
    },

    drawAction: function (now) {
      var hand = this.anchorPos('hero', 'hand');
      var target = this.propPoint();
      if (!hand || !target) return;
      var custom = FUSE.actionDefs && FUSE.actionDefs[this.config.action];
      if (this.chapterMode) return;
      if (custom && custom.draw) custom.draw(this, hand, target, now);
      else if (this.config.action === 'fuse') this.drawFuse(hand, target, now);
      else if (this.config.action === 'candles') this.drawCandles(hand, target, now);
      else this.drawBeam(hand, target, now);
    },

    drawFuse: function (hand, fuse, now) {
      var ctx = this.ctx;
      var cp = { x: (hand.x + fuse.x) / 2, y: Math.max(hand.y, fuse.y) + 20 };
      var pts = [];
      for (var i = 0; i <= 48; i++) {
        var s = i / 48, mt = 1 - s;
        pts.push({
          x: mt * mt * hand.x + 2 * mt * s * cp.x + s * s * fuse.x,
          y: mt * mt * hand.y + 2 * mt * s * cp.y + s * s * fuse.y
        });
      }

      var burn = this.burn || 0;
      var cut = Math.round(burn * 48);

      if (cut < 48) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(pts[cut].x, pts[cut].y);
        for (var j = cut + 1; j <= 48; j++) ctx.lineTo(pts[j].x, pts[j].y);
        ctx.setLineDash([4, 5]);
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = 'rgba(244,231,210,.72)';
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.restore();
      }

      if (cut > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (var k = 1; k <= cut; k++) ctx.lineTo(pts[k].x, pts[k].y);
        ctx.lineWidth = 2.8;
        ctx.strokeStyle = 'rgba(38,28,20,.92)';
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = 'rgba(255,140,70,.45)';
        ctx.stroke();
        ctx.restore();
      }

      var head = pts[cut];
      var flick = 0.78 + Math.sin(now * 0.02) * 0.14 + Math.random() * 0.14;

      if (cut < 48) {
        var g = ctx.createRadialGradient(head.x, head.y, 0, head.x, head.y, 24 * flick);
        g.addColorStop(0, 'rgba(255,248,222,.98)');
        g.addColorStop(0.26, 'rgba(255,186,76,.9)');
        g.addColorStop(1, 'rgba(255,90,40,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(head.x, head.y, 24 * flick, 0, TAU);
        ctx.fill();

        if (Math.random() < 0.72) {
          this.spawn({
            kind: 'spark',
            x: head.x, y: head.y,
            vx: (Math.random() - 0.5) * 2.8,
            vy: -0.4 - Math.random() * 2.6,
            life: 320 + Math.random() * 420,
            size: 0.9 + Math.random() * 1.7,
            color: Math.random() < 0.55 ? '#ffd166' : '#ff8a3c',
            grav: 0.055
          });
        }
      } else {
        var t = now * 0.012;
        var fh = 27 + Math.sin(t) * 5 + Math.random() * 6;
        var fw = 11 + Math.cos(t * 1.3) * 2;
        var g2 = ctx.createRadialGradient(fuse.x, fuse.y - fh * 0.3, 0, fuse.x, fuse.y - fh * 0.3, fh * 1.6);
        g2.addColorStop(0, 'rgba(255,248,220,.92)');
        g2.addColorStop(0.34, 'rgba(255,170,60,.58)');
        g2.addColorStop(1, 'rgba(255,80,30,0)');
        ctx.fillStyle = g2;
        ctx.beginPath();
        ctx.arc(fuse.x, fuse.y - fh * 0.3, fh * 1.6, 0, TAU);
        ctx.fill();

        ctx.fillStyle = 'rgba(255,170,60,.88)';
        ctx.beginPath();
        ctx.moveTo(fuse.x, fuse.y - fh);
        ctx.quadraticCurveTo(fuse.x + fw, fuse.y - fh * 0.35, fuse.x, fuse.y);
        ctx.quadraticCurveTo(fuse.x - fw, fuse.y - fh * 0.35, fuse.x, fuse.y - fh);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,250,225,.96)';
        ctx.beginPath();
        ctx.ellipse(fuse.x, fuse.y - fh * 0.35, fw * 0.36, fh * 0.28, 0, 0, TAU);
        ctx.fill();
      }
    },

    drawCandles: function (hand, target, now) {
      var ctx = this.ctx;
      var flick = 0.8 + Math.sin(now * 0.02) * 0.12 + Math.random() * 0.12;

      /* the match flame in the hero's hand */
      var g = ctx.createRadialGradient(hand.x, hand.y, 0, hand.x, hand.y, 22 * flick);
      g.addColorStop(0, 'rgba(255,250,225,.95)');
      g.addColorStop(0.3, 'rgba(255,196,90,.7)');
      g.addColorStop(1, 'rgba(255,120,50,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(hand.x, hand.y, 22 * flick, 0, TAU);
      ctx.fill();

      /* warm pool over the cake as candles catch */
      var lit = this.flameEls ? this.flameEls.length : 5;
      var on = 0;
      for (var i = 0; i < lit; i++) if (this.flameEls[i].classList.contains('is-on')) on++;
      var strength = on / Math.max(1, lit);
      if (strength > 0) {
        var gr = ctx.createRadialGradient(target.x, target.y, 0, target.x, target.y, 90 + 40 * strength);
        gr.addColorStop(0, 'rgba(255,224,150,' + (0.24 * strength + 0.05).toFixed(3) + ')');
        gr.addColorStop(1, 'rgba(255,150,70,0)');
        ctx.fillStyle = gr;
        ctx.beginPath();
        ctx.arc(target.x, target.y, 90 + 40 * strength, 0, TAU);
        ctx.fill();
      }

      if (Math.random() < 0.25) {
        this.spawn({
          kind: 'spark',
          x: target.x + (Math.random() - 0.5) * 70,
          y: target.y - Math.random() * 8,
          vx: (Math.random() - 0.5) * 0.5,
          vy: -0.3 - Math.random() * 0.7,
          life: 420 + Math.random() * 500,
          size: 0.8 + Math.random(),
          color: '#ffd166',
          grav: -0.004
        });
      }
    },

    drawBeam: function (hand, target, now) {
      var ctx = this.ctx;
      var burn = this.burn || 0;
      var strength = 0.18 + burn * 0.82;
      var cp = {
        x: (hand.x + target.x) / 2 + Math.sin(now * 0.002) * 10,
        y: Math.min(hand.y, target.y) - 26 - burn * 10
      };

      var grad = ctx.createLinearGradient(hand.x, hand.y, target.x, target.y);
      grad.addColorStop(0, 'rgba(201,247,255,' + (0.15 + strength * 0.5).toFixed(3) + ')');
      grad.addColorStop(0.5, 'rgba(122,231,255,' + (0.25 + strength * 0.6).toFixed(3) + ')');
      grad.addColorStop(1, 'rgba(143,123,255,' + (0.2 + strength * 0.5).toFixed(3) + ')');

      ctx.save();
      ctx.lineCap = 'round';
      ctx.shadowColor = 'rgba(122,231,255,.85)';
      ctx.shadowBlur = 14 + burn * 18;
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.4 + burn * 2.6;
      ctx.setLineDash([7, 12]);
      ctx.lineDashOffset = -now * 0.06;
      ctx.beginPath();
      ctx.moveTo(hand.x, hand.y);
      ctx.quadraticCurveTo(cp.x, cp.y, target.x, target.y);
      ctx.stroke();
      ctx.restore();

      /* energy travelling along the arc */
      var u = ((now * 0.00055) % 1);
      for (var i = 0; i < 3; i++) {
        var k = (u + i / 3) % 1;
        var mt = 1 - k;
        var px = mt * mt * hand.x + 2 * mt * k * cp.x + k * k * target.x;
        var py = mt * mt * hand.y + 2 * mt * k * cp.y + k * k * target.y;
        var g = ctx.createRadialGradient(px, py, 0, px, py, 10);
        g.addColorStop(0, 'rgba(255,255,255,.95)');
        g.addColorStop(0.4, 'rgba(122,231,255,.7)');
        g.addColorStop(1, 'rgba(122,231,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, 10, 0, TAU);
        ctx.fill();
        if (Math.random() < 0.15) {
          this.spawn({
            kind: 'spark',
            x: px, y: py,
            vx: (Math.random() - 0.5) * 1.4,
            vy: (Math.random() - 0.5) * 1.4,
            life: 300 + Math.random() * 400,
            size: 0.8 + Math.random(),
            color: '#7ae7ff',
            grav: 0
          });
        }
      }

      /* the receiving orb */
      var pulse = 1 + Math.sin(now * 0.004) * 0.14 + burn * 0.3;
      var og = ctx.createRadialGradient(target.x, target.y, 0, target.x, target.y, 42 * pulse);
      og.addColorStop(0, 'rgba(255,255,255,' + (0.3 + burn * 0.6).toFixed(3) + ')');
      og.addColorStop(0.32, 'rgba(122,231,255,' + (0.16 + burn * 0.45).toFixed(3) + ')');
      og.addColorStop(1, 'rgba(107,76,255,0)');
      ctx.fillStyle = og;
      ctx.beginPath();
      ctx.arc(target.x, target.y, 42 * pulse, 0, TAU);
      ctx.fill();

      ctx.save();
      ctx.strokeStyle = 'rgba(201,247,255,' + (0.25 + burn * 0.6).toFixed(3) + ')';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(target.x, target.y, 28 * pulse, 9 * pulse, Math.sin(now * 0.001) * 0.4, 0, TAU);
      ctx.stroke();
      ctx.restore();
    },

    drawParticles: function (dt) {
      var ctx = this.ctx;
      var f = Math.min(2.4, dt / 16.667);
      var alive = [];
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (var i = 0; i < this.particles.length; i++) {
        var p = this.particles[i];
        p.px = p.x; p.py = p.y;
        p.vy += p.grav * f;
        p.vx *= Math.pow(p.drag, f);
        p.vy *= Math.pow(p.drag, f);
        p.x += p.vx * f;
        p.y += p.vy * f;
        p.rot = (p.rot || 0) + (p.spin || 0) * f;
        p.life -= dt;
        if (p.life <= 0) continue;

        var a = clamp(p.life / p.maxLife, 0, 1);

        if (p.kind === 'smoke' || p.kind === 'dust') {
          var r = p.size * (1 + (1 - a) * 2.2);
          ctx.globalAlpha = a * (p.kind === 'dust' ? 0.2 : 0.16);
          ctx.fillStyle = 'rgb(' + p.color + ')';
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, TAU);
          ctx.fill();
        } else if (p.kind === 'confetti') {
          ctx.globalAlpha = a;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
          ctx.restore();
        } else {
          ctx.globalAlpha = a;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = p.size * (0.3 + a * 0.7);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p.px, p.py);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();

          ctx.globalAlpha = a * 0.22;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 2.6, 0, TAU);
          ctx.fill();
        }
        alive.push(p);
      }
      ctx.restore();
      this.particles = alive;
    }
  };

  global.FUSE = global.FUSE || {};
  global.FUSE.Stage = Stage;
  global.FUSE.normalizeConfig = normalize;
  global.FUSE.defaultConfig = defaultConfig;
})(window);
