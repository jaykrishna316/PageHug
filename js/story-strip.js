// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-cb304f38
/* =========================================================================
   story-strip.js — "story templates" that play in the bottom strip.

   A story template is a short story turned into BEATS (a storyboard). Each beat
   owns a slice of the scroll (0..1). The template draws the whole panorama onto
   one canvas as a pure function of scroll progress `p`, so it scrubs forwards
   AND backwards, exactly like every other Fuse scene. Only ambient life
   (flames, drifting embers) uses the clock, never the story itself.

   Template contract (see js/story-death-of-evil.js for a full example):

     FUSE.Story.register({
       id: 'death-of-evil',
       label: 'Death of Evil',
       beats: [ { id, from, to, caption }, … ],     // the storyboard, also kept in stories/*.story.json
       draw(g, S) { … }                              // paint one frame
     });

   S (the frame context) gives the template:
     S.W, S.H            size in CSS pixels      S.p            scroll progress 0..1
     S.time              seconds (ambient only)  S.celebrate    true once the finale started
     S.cT                seconds since the finale started
     S.seg(a,b)          0..1 progress of p between a and b
     S.cache             a per-renderer object the template may keep canvases in

   Orientation: the engine is axis-agnostic. A template decides how it uses the
   strip; this first template is horizontal (the bottom strip is a wide panorama).
   ========================================================================= */
(function (global) {
  'use strict';
  var FUSE = global.FUSE = global.FUSE || {};
  var TEMPLATES = {};

  /* ---------- tiny maths kit shared by templates ------------------------- */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function hash(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function noise(x) { var i = Math.floor(x), f = x - i; return lerp(hash(i), hash(i + 1), smooth(f)); }
  function mix(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
  function rgba(c, a) { return 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + (a == null ? 1 : Math.round(a * 1000) / 1000) + ')'; }
  /* keyframes [[p, value], …] with an ease between each pair */
  function track(keys, p) {
    if (p <= keys[0][0]) return keys[0][1];
    for (var i = 0; i < keys.length - 1; i++) {
      if (p < keys[i + 1][0]) return lerp(keys[i][1], keys[i + 1][1], smooth((p - keys[i][0]) / (keys[i + 1][0] - keys[i][0])));
    }
    return keys[keys.length - 1][1];
  }
  var util = { clamp: clamp, lerp: lerp, smooth: smooth, hash: hash, noise: noise, mix: mix, rgba: rgba, track: track };

  /* ---------- renderer: one canvas + one template ------------------------ */
  function Renderer(canvas, tpl) {
    this.cv = canvas;
    this.g = canvas.getContext('2d');
    this.tpl = tpl;
    this.W = 0; this.H = 0; this.dpr = 1;
    this.S = { cache: {}, W: 0, H: 0, p: 0, time: 0, celebrate: false, cT: 0, seg: null };
    var S = this.S;
    S.seg = function (a, b) { return clamp((S.p - a) / (b - a), 0, 1); };
    S.util = util;
  }
  Renderer.prototype.fit = function () {
    var w = this.cv.clientWidth, h = this.cv.clientHeight;
    if (!w || !h) return false;
    var dpr = Math.min(this.maxDpr || 2, global.devicePixelRatio || 1);
    if (w !== this.W || h !== this.H || dpr !== this.dpr) {
      this.W = w; this.H = h; this.dpr = dpr;
      this.cv.width = Math.round(w * dpr);
      this.cv.height = Math.round(h * dpr);
      this.S.cache = {};
    }
    this.S.W = w; this.S.H = h; this.S.dpr = dpr;
    return true;
  };
  Renderer.prototype.render = function (p, nowMs, opts) {
    if (!this.fit()) return;
    opts = opts || {};
    var S = this.S, g = this.g;
    S.still = stillMotion();                 /* reduced motion: freeze ambient flicker and drift */
    S.time = S.still ? 0 : nowMs / 1000;
    /* Live scrolling: the drawn progress glides toward the scroll position with a
       critically-damped ease, so the scene keeps moving smoothly after the reader
       stops and wheel notches never look like jumps. S.vel is the glide speed. */
    var target = clamp(p, 0, 1);
    if (opts.snap || S.still || this.cur == null) { this.cur = target; S.vel = 0; this.lastT = nowMs; }
    else {
      var dt = Math.min(0.064, Math.max(0, (nowMs - this.lastT) / 1000));
      if (dt > 0) {
        var prev = this.cur, k = 1 - Math.exp(-dt * (opts.celebrate ? 30 : 11));
        this.cur += (target - this.cur) * k;
        if (Math.abs(target - this.cur) < 0.00004) this.cur = target;
        S.vel = (this.cur - prev) / dt;
        this.lastT = nowMs;
      }
    }
    S.target = target;
    S.p = this.cur;
    S.bg = this.bg || global.FUSE.bgMode || null;
    S.celebrate = !!opts.celebrate;
    S.cT = opts.celebrateT || 0;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.clearRect(0, 0, this.W, this.H);
    this.tpl.draw(g, S);
    /* a strip is never see-through: whatever the template left clear gets a dark base, so page text can never show through it.
       (The visitor's own Transparency control still works; it fades the whole strip.) */
    var eff = S.bg || (this.tpl.spec && this.tpl.spec.background) || 'scene';
    g.save();
    if (eff === 'clear' || eff === 'glass') {
      if (!this.tpl.nativeBg) { var fa = g.createLinearGradient(0, 0, 0, this.H); fa.addColorStop(0, 'rgba(0,0,0,' + (eff === 'clear' ? 0.92 : 0.5) + ')'); fa.addColorStop(0.7, 'rgba(0,0,0,0)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = fa; g.fillRect(0, 0, this.W, this.H); }
      g.globalCompositeOperation = 'destination-over'; if (eff === 'glass') { g.fillStyle = 'rgba(11,10,18,0.28)'; g.fillRect(0, 0, this.W, this.H); }
    } else { g.globalCompositeOperation = 'destination-over'; g.fillStyle = eff === 'light' ? '#f3eef8' : '#0b0a12'; g.fillRect(0, 0, this.W, this.H); }
    g.restore();
  };
  Renderer.prototype.caption = function (p) {
    var b = this.tpl.beats || [];
    for (var i = b.length - 1; i >= 0; i--) if (p >= b[i].from) return b[i].caption;
    return b.length ? b[0].caption : '';
  };

  /* ---------- hosting inside the Stage (same pattern as Journey) ---------- */
  var raf = 0, hosts = [];
  function loop(now) {
    raf = 0;
    var alive = [];
    for (var i = 0; i < hosts.length; i++) {
      var h = hosts[i];
      if (!h.cv.isConnected) { if (h.tk) { try { h.tk.stop(); } catch (e) { } h.tk = null; } continue; }
      alive.push(h);
      var st = h.stage;
      if (st.celebrating && !h.cStart) h.cStart = now;
      if (!st.celebrating) h.cStart = 0;
      stageTakeover(h);
      h.r.render(st.progress, now, { celebrate: !!st.celebrating, celebrateT: h.cStart ? (now - h.cStart) / 1000 : 0 });
    }
    hosts = alive;
    if (hosts.length) raf = global.requestAnimationFrame(loop);
  }
  /* the full-page ending for strips hosted inside the Fuse page (the standalone host does this itself) */
  function stageTakeover(h) {
    var F = global.FUSE, K = F && F.StoryKit, TK = F && F.Takeover, spec = K && K.specs && K.specs[h.id];
    if (!TK || !spec || !spec.takeover || spec.takeover.style === 'none') return;
    var p = h.stage.progress, at = spec.takeover.at || (spec.finale && spec.finale.at) || 0.965;
    if (p >= at && !h.tk && !h.tkDone) {
      var rc = h.cv.getBoundingClientRect(), lp = spec.takeover.anchor && K.lastPos ? K.lastPos[h.id + ':' + spec.takeover.anchor] : null;
      var b = F.Brand || {}, sb = spec.brand || {};
      var brand = { name: b.name || sb.name || 'Your Brand Here', color: b.color || sb.color || '#e5443a', accent: b.accent || sb.accent || '#ffffff', tagline: b.tagline || sb.tagline || '', cta: b.cta || sb.cta || { label: 'Shop now', url: '#' }, products: b.products || sb.products || [] };
      h.tk = TK.start(spec.takeover, { brand: brand, stripRect: { left: rc.left, top: rc.top, width: rc.width, height: rc.height }, anchor: lp ? { x: lp.x, y: lp.y, k: lp.k } : null, getRect: function () { return h.cv.getBoundingClientRect(); } });
    } else if (p < at - 0.012 && (h.tk || h.tkDone)) { if (h.tk) h.tk.stop(); h.tk = null; h.tkDone = false; }
    else if (h.tk && h.tk.dismissed) { h.tk = null; h.tkDone = true; }
  }
  function stillMotion() {
    return !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function hostFor(stage) {
    var cv = stage.actorLayer.querySelector('canvas[data-story]');
    if (!cv) return null;
    for (var i = 0; i < hosts.length; i++) if (hosts[i].cv === cv) return hosts[i];
    var tpl = TEMPLATES[cv.getAttribute('data-story')];
    if (!tpl) return null;
    var h = { cv: cv, id: cv.getAttribute('data-story'), stage: stage, r: new Renderer(cv, tpl), cStart: 0, tk: null, tkDone: false };
    hosts.push(h);
    if (!raf) raf = global.requestAnimationFrame(loop);
    return h;
  }

  FUSE.Story = {
    util: util,
    templates: TEMPLATES,
    register: function (tpl) {
      TEMPLATES[tpl.id] = tpl;
      FUSE.finaleTypes = FUSE.finaleTypes || ['fireworks', 'confetti', 'bubbles', 'stars'];
      if (FUSE.finaleTypes.indexOf('story') < 0) FUSE.finaleTypes.push('story');
      FUSE.labels = FUSE.labels || { actions: {}, finales: {} };
      FUSE.labels.finales.story = '📖 Story ending';
    },
    get: function (id) { return TEMPLATES[id] || null; },
    create: function (canvas, id) { return TEMPLATES[id] ? new Renderer(canvas, TEMPLATES[id]) : null; },
    markup: function (cfg) {
      var def = FUSE.propDefs[cfg.prop] || {};
      return '<canvas class="ss" data-story="' + def.story + '" aria-hidden="true"></canvas>';
    },
    /* called by Stage.apply on every progress change; returns the caption for the HUD */
    update: function (stage, p) {
      var h = hostFor(stage);
      if (!h) return '';
      h.r.render(p, global.performance.now(), { celebrate: !!stage.celebrating, celebrateT: h.cStart ? (global.performance.now() - h.cStart) / 1000 : 0 });
      return h.r.caption(p);
    }
  };
})(window);
