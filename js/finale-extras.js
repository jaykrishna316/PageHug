// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-2632e489
/* =========================================================================
   finale-extras.js — the newer finales
     ants  : ants march out of the hill, each holding a product picture
     card  : the present pops open into a card with marketing pictures
     drain : the whole page swirls down the bathtub drain, leaving a blank
             page with a reset button
   The first two play inside the bottom strip (the stage), like everything
   else. Only "drain" takes over the page, on purpose.
   Finale.play() hands off to FUSE.Extras.play(type, ctx) for these types.
   ========================================================================= */
(function (global) {
  'use strict';

  var FUSE = global.FUSE;
  var U = FUSE.util;
  var TAU = Math.PI * 2;

  function reduced() {
    return !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  var running = null;     // { type, stop() }
  var timers = [];

  function later(fn, ms) {
    var id = setTimeout(fn, ms);
    timers.push(id);
    return id;
  }
  function clearTimers() {
    for (var i = 0; i < timers.length; i++) clearTimeout(timers[i]);
    timers = [];
  }

  function groundHeight(stage) {
    var g = stage.sceneEl.querySelector('.stage__ground');
    return g ? g.getBoundingClientRect().height : 48;
  }

  function banner(layer, config) {
    var f = config.finale || {};
    if (!f.word && !f.note) return null;
    var el = document.createElement('div');
    el.className = 'fx-banner';
    el.innerHTML = (f.word ? '<strong>' + U.esc(f.word) + '</strong>' : '') +
      (f.note ? '<span>' + U.esc(f.note) + '</span>' : '');
    layer.appendChild(el);
    return el;
  }

  function makeLayer(stage, cls) {
    var layer = document.createElement('div');
    layer.className = 'fx-layer ' + cls;
    stage.sceneEl.appendChild(layer);
    return layer;
  }

  /* ---------- ants ------------------------------------------------------ */

  var ANT = '<svg class="fx-ant__svg" viewBox="0 0 40 30" aria-hidden="true">' +
    '<g class="fx-ant__legs"><path d="M14 18 L6 24 M14 18 L9 28 M18 19 L15 28 M22 19 L26 28 M26 18 L31 28 M26 18 L35 23" stroke="#1b1410" stroke-width="1.7" stroke-linecap="round" fill="none"/></g>' +
    '<ellipse cx="11" cy="18" rx="6.5" ry="5" fill="#2e251a"/><ellipse cx="19" cy="17" rx="4.2" ry="4" fill="#3d3223"/>' +
    '<ellipse cx="27" cy="18" rx="7" ry="5.6" fill="#2e251a"/><circle cx="33" cy="13" r="3.4" fill="#2e251a"/>' +
    '<circle cx="34.4" cy="11.8" r="1" fill="#fff" opacity=".9"/><path d="M34 10 L37 6 M34.6 10 L38.4 8" stroke="#1b1410" stroke-width="1" stroke-linecap="round"/>' +
    '<path d="M29 12l3-4" stroke="#1b1410" stroke-width="1.3" stroke-linecap="round"/></svg>';

  function playAnts(ctx) {
    var stage = ctx.stage;
    var sr = stage.sceneRect();
    var W = sr.width, H = sr.height;
    var hole = stage.propPoint();
    var gH = groundHeight(stage);
    var feetY = H - gH + 8;
    var tile = Math.round(U.clamp(H * 0.3, 34, 82));
    var antW = Math.round(tile * 0.78);
    var list = FUSE.products.list();
    var n = reduced() ? 5 : (W < 640 ? 6 : 10);

    var layer = makeLayer(stage, 'fx-layer--ants');
    layer.style.setProperty('--tile', tile + 'px');
    layer.style.setProperty('--antw', antW + 'px');
    var bn = banner(layer, ctx.config);
    if (bn) later(function () { bn.classList.add('is-on'); }, 500);

    var left = 0.06 * W + tile * 0.5;
    var right = 0.95 * W - tile * 0.5;
    var step = n > 1 ? (right - left) / (n - 1) : 0;
    var ants = [];
    var arrived = 0;
    var total = 0;

    for (var i = 0; i < n; i++) {
      /* interleave so neighbours are different products and ants cross paths */
      var order = (i % 2 === 0) ? i / 2 : n - 1 - Math.floor(i / 2);
      var tx = left + order * step;
      var el = document.createElement('div');
      el.className = 'fx-ant';
      el.style.left = hole.x + 'px';
      el.style.top = feetY + 'px';
      el.innerHTML =
        '<div class="fx-ant__pop"><div class="fx-ant__walk' + (tx < hole.x ? ' is-left' : '') + '">' +
          '<div class="fx-ant__tile">' + FUSE.products.tile(list[i % list.length], 'ptile ptile--ant') + '<i class="fx-ant__arms"></i></div>' +
          ANT +
        '</div></div>';
      layer.appendChild(el);

      var dist = Math.abs(tx - hole.x);
      var walkMs = 700 + dist * 5.2;
      var start = 260 + i * 330;
      total = Math.max(total, start + 560 + walkMs);
      ants.push({ el: el, tx: tx, start: start, walkMs: walkMs });
    }

    ants.forEach(function (a) {
      var pop = a.el.querySelector('.fx-ant__pop');
      var dy = hole.y - feetY;
      later(function () {
        a.el.classList.add('is-out');
        if (pop.animate && !reduced()) {
          pop.animate([
            { transform: 'translateY(' + dy + 'px) scale(.15)', opacity: 0 },
            { transform: 'translateY(' + (dy - 34) + 'px) scale(.7)', opacity: 1, offset: 0.42 },
            { transform: 'translateY(0) scale(1)', opacity: 1 }
          ], { duration: 560, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'forwards' });
        } else {
          pop.style.opacity = '1';
        }
      }, a.start);
      later(function () {
        a.el.classList.add('is-walking');
        a.el.style.transition = 'left ' + a.walkMs + 'ms cubic-bezier(.35,.1,.5,1)';
        a.el.style.left = a.tx + 'px';
      }, a.start + 520);
      later(function () {
        a.el.classList.remove('is-walking');
        a.el.classList.add('is-holding');
        arrived++;
        if (arrived === ants.length) layer.classList.add('is-proud');
      }, a.start + 520 + a.walkMs);
    });

    later(function () { ctx.done(); }, total + 300);

    running = {
      type: 'ants',
      stop: function () {
        if (layer.parentNode) layer.parentNode.removeChild(layer);
      }
    };
  }

  /* ---------- card ------------------------------------------------------ */

  function playCard(ctx) {
    var stage = ctx.stage;
    var sr = stage.sceneRect();
    var W = sr.width, H = sr.height;
    var pt = stage.propPoint();
    var list = FUSE.products.list().slice(0, 6);
    var f = ctx.config.finale || {};

    var layer = makeLayer(stage, 'fx-layer--card');
    var gH = groundHeight(stage);
    var cardH = Math.round(U.clamp(H - gH - 24, 80, 280));
    var compact = cardH < 150;
    var cols = compact ? list.length : (list.length > 4 ? 3 : 2);
    var rows = Math.ceil(list.length / cols);
    var padY = Math.round(U.clamp(H * 0.05, compact ? 6 : 12, 20));
    var gap = compact ? 5 : 7;
    var cell = Math.floor((cardH - (padY * 2 + 8) - gap * (rows - 1)) / rows);
    var cardW = compact
      ? Math.round(Math.min(W * 0.96, (W < 640 ? 120 : 190) + cols * (cell + gap) + padY * 2))
      : Math.round(Math.min(W * 0.94, W < 640 ? 430 : cardH * 2.6));
    if (compact && W * 0.96 < (W < 640 ? 120 : 190) + cols * (cell + gap) + padY * 2) {
      cell = Math.floor((cardW - (W < 640 ? 120 : 190) - padY * 2) / cols - gap);
    }

    var card = document.createElement('div');
    card.className = 'fx-card' + (compact ? ' is-compact' : '');
    card.style.width = cardW + 'px';
    card.style.height = cardH + 'px';
    card.style.padding = (padY + 8) + 'px ' + (padY + 6) + 'px ' + padY + 'px';
    card.style.setProperty('--cols', cols);
    card.style.setProperty('--cell', cell + 'px');
    card.innerHTML =
      '<span class="fx-card__ribbon" aria-hidden="true"></span>' +
      '<div class="fx-card__copy">' +
        '<span class="fx-card__tag">A little something</span>' +
        '<strong class="fx-card__title">' + U.esc(f.word || 'Just for you') + '</strong>' +
        '<span class="fx-card__note">' + U.esc(f.note || '') + '</span>' +
      '</div>' +
      '<div class="fx-card__grid">' +
        list.map(function (item, i) {
          return '<span class="fx-card__cell" style="--i:' + i + '">' + FUSE.products.tile(item, 'ptile ptile--card') + '</span>';
        }).join('') +
      '</div>';
    layer.appendChild(card);

    var cx = U.clamp(W * 0.46, cardW / 2 + 8, W - cardW / 2 - 8);
    var cy = H - gH - cardH / 2 - 8;
    card.style.left = cx + 'px';
    card.style.top = cy + 'px';

    var fromX = pt.x - cx;
    var fromY = pt.y - cy;
    if (card.animate && !reduced()) {
      card.animate([
        { transform: 'translate(-50%,-50%) translate(' + fromX + 'px,' + fromY + 'px) scale(.08) rotate(-24deg)', opacity: 0 },
        { transform: 'translate(-50%,-50%) translate(' + (fromX * 0.1) + 'px,' + (fromY * 0.1 - 30) + 'px) scale(1.06) rotate(3deg)', opacity: 1, offset: 0.68 },
        { transform: 'translate(-50%,-50%) rotate(-1.5deg)', opacity: 1 }
      ], { duration: 980, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'forwards' });
    } else {
      card.style.transform = 'translate(-50%,-50%)';
      card.style.opacity = '1';
    }
    later(function () { card.classList.add('is-open'); }, reduced() ? 0 : 700);
    later(function () { ctx.done(); }, 2200);

    running = {
      type: 'card',
      stop: function () {
        if (layer.parentNode) layer.parentNode.removeChild(layer);
      }
    };
  }

  /* ---------- drain: the whole page goes down the plughole ------------- */

  var ITEM_SEL = '.scene-card, .step, .cast__card, .feature, .stat-row > div, .code-wrap, .hero__cta .btn';

  function collectDrainTargets() {
    var seen = [];
    var out = [];
    function push(el) {
      if (!el || seen.indexOf(el) >= 0) return;
      seen.push(el);
      out.push(el);
    }
    var vh = global.innerHeight, vw = global.innerWidth;
    function onScreen(el) {
      var r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.bottom > -40 && r.top < vh + 40 && r.right > -40 && r.left < vw + 40;
    }
    var blocks = document.querySelectorAll('[data-drain]');
    for (var i = 0; i < blocks.length; i++) {
      var kids = blocks[i].querySelectorAll(ITEM_SEL);
      if (kids.length) {
        for (var k = 0; k < kids.length; k++) if (onScreen(kids[k])) push(kids[k]);
        /* any heading or copy in the same block that is not inside an item */
        var loose = blocks[i].children;
        for (var l = 0; l < loose.length; l++) {
          if (!loose[l].matches(ITEM_SEL) && !loose[l].querySelector(ITEM_SEL) && onScreen(loose[l])) push(loose[l]);
        }
      } else if (onScreen(blocks[i])) {
        push(blocks[i]);
      }
    }
    var extra = document.querySelectorAll('.topbar, .site-footer__top, .site-footer__bottom, .end-title, .end-copy');
    for (var e = 0; e < extra.length; e++) if (onScreen(extra[e])) push(extra[e]);
    /* anything else sitting directly in a section (a lone button, a lede…) goes too */
    var loose2 = document.querySelectorAll('main > section > *');
    for (var q = 0; q < loose2.length; q++) {
      var el2 = loose2[q];
      var covered = false;
      for (var z = 0; z < out.length; z++) {
        if (out[z] === el2 || out[z].contains(el2) || el2.contains(out[z])) { covered = true; break; }
      }
      if (!covered && onScreen(el2) && !el2.classList.contains('hero__glow')) push(el2);
    }
    /* never move something that lives inside another target */
    return out.filter(function (el) {
      for (var j = 0; j < out.length; j++) if (out[j] !== el && out[j].contains(el)) return false;
      return true;
    });
  }

  function playDrain(ctx) {
    var stage = ctx.stage;
    var sr = stage.sceneRect();
    var pt = stage.propPoint();
    var cx = sr.left + pt.x;
    var cy = sr.top + pt.y;
    var vw = global.innerWidth, vh = global.innerHeight;
    var f = ctx.config.finale || {};
    var calm = reduced();

    var targets = collectDrainTargets().map(function (el) {
      var r = el.getBoundingClientRect();
      var ex = r.left + r.width / 2, ey = r.top + r.height / 2;
      var dx = ex - cx, dy = ey - cy;
      return { el: el, dx: dx, dy: dy, r0: Math.sqrt(dx * dx + dy * dy), a0: Math.atan2(dy, dx), saved: el.getAttribute('style') };
    });
    var maxR = 1;
    targets.forEach(function (t) { if (t.r0 > maxR) maxR = t.r0; });

    document.documentElement.classList.add('is-drained');
    document.body.classList.add('is-drained');

    /* swirling water over the page */
    var cv = document.createElement('canvas');
    cv.className = 'drain-water';
    cv.width = vw;
    cv.height = vh;
    document.body.appendChild(cv);
    var g = cv.getContext('2d');

    /* the blank page grows out of the hole */
    var blank = document.createElement('div');
    blank.className = 'drain-blank';
    blank.setAttribute('role', 'alertdialog');
    blank.setAttribute('aria-labelledby', 'drainTitle');
    blank.style.setProperty('--hx', cx + 'px');
    blank.style.setProperty('--hy', cy + 'px');
    blank.innerHTML =
      '<div class="drain-blank__inner">' +
        '<span class="drain-blank__drop" aria-hidden="true">💧</span>' +
        '<h2 id="drainTitle">' + U.esc(f.word || 'All gone.') + '</h2>' +
        '<p>' + U.esc(f.note || 'Everything just went down the drain.') + '</p>' +
        '<button class="btn btn--hot btn--lg" type="button" data-drain-reset>Reset the page</button>' +
        '<small>or press Esc</small>' +
      '</div>';
    document.body.appendChild(blank);

    var DUR = calm ? 450 : 1700;
    var STAG = calm ? 0 : 1100;
    var t0 = performance.now();
    var raf = 0;
    var blankShown = false;
    var textShown = false;
    var finished = false;
    var END = calm ? 700 : STAG + DUR;

    targets.forEach(function (t) {
      t.el.style.transition = 'none';
      t.el.style.pointerEvents = 'none';
      t.el.style.willChange = 'transform, opacity';
      t.delay = calm ? 0 : (t.r0 / maxR) * STAG;
    });

    function frame(now) {
      var t = now - t0;
      var water = U.clamp(t / 700, 0, 1);
      g.clearRect(0, 0, vw, vh);

      if (!calm) {
        var R = Math.max(vw, vh) * 0.9;
        var spin = t * 0.0021;
        var holeR = 12 + water * 30 + U.easeIn(U.clamp((t - 1900) / 1100, 0, 1)) * 40;
        g.save();
        g.globalAlpha = 0.5 * water * (1 - U.clamp((t - 2600) / 700, 0, 1));
        var wg = g.createRadialGradient(cx, cy, 0, cx, cy, R * 0.7);
        wg.addColorStop(0, 'rgba(14,60,92,.85)');
        wg.addColorStop(0.5, 'rgba(34,120,170,.32)');
        wg.addColorStop(1, 'rgba(60,170,220,0)');
        g.fillStyle = wg;
        g.fillRect(0, 0, vw, vh);
        g.restore();

        for (var arm = 0; arm < 7; arm++) {
          g.beginPath();
          for (var s = 0; s <= 60; s++) {
            var u = s / 60;
            var rr = holeR + u * R * 0.8;
            var ang = spin * (1.6 - u) + arm * (TAU / 7) + Math.pow(u, 0.6) * 7;
            var px = cx + Math.cos(ang) * rr;
            var py = cy + Math.sin(ang) * rr * 0.9;
            if (s === 0) g.moveTo(px, py); else g.lineTo(px, py);
          }
          g.lineCap = 'round';
          g.strokeStyle = 'rgba(190,238,255,' + (0.1 + 0.2 * water) * (1 - U.clamp((t - 2600) / 700, 0, 1)) + ')';
          g.lineWidth = 2 + (arm % 3);
          g.stroke();
        }

        var hg = g.createRadialGradient(cx, cy, 0, cx, cy, holeR * 1.9);
        hg.addColorStop(0, 'rgba(1,5,10,1)');
        hg.addColorStop(0.55, 'rgba(1,5,10,.92)');
        hg.addColorStop(1, 'rgba(1,5,10,0)');
        g.fillStyle = hg;
        g.beginPath();
        g.arc(cx, cy, holeR * 1.9, 0, TAU);
        g.fill();
      }

      var allGone = true;
      for (var i = 0; i < targets.length; i++) {
        var tg = targets[i];
        var u2 = U.clamp((t - tg.delay) / DUR, 0, 1);
        if (u2 < 1) allGone = false;
        if (calm) {
          tg.el.style.opacity = String(1 - u2);
          continue;
        }
        var e = u2 * u2 * (3 - 2 * u2);
        var radius = tg.r0 * Math.pow(1 - e, 1.5);
        var ang2 = tg.a0 + e * Math.PI * 3.4;
        var nx = Math.cos(ang2) * radius;
        var ny = Math.sin(ang2) * radius;
        var sc = Math.max(0, 1 - Math.pow(e, 0.85));
        tg.el.style.transform = 'translate(' + (nx - tg.dx).toFixed(1) + 'px,' + (ny - tg.dy).toFixed(1) + 'px) rotate(' + (e * 620).toFixed(1) + 'deg) scale(' + sc.toFixed(3) + ')';
        tg.el.style.opacity = String(1 - Math.pow(e, 3));
      }

      /* the strip itself gets pulled in last */
      var se = U.clamp((t - STAG * 0.8) / (DUR * 0.9), 0, 1);
      if (!calm) stage.root.style.opacity = String(1 - se);

      if (!blankShown && t > (calm ? 150 : END - 450)) {
        blankShown = true;
        blank.classList.add('is-on');
      }
      if (!textShown && t > (calm ? 350 : END + 650)) {
        textShown = true;
        blank.classList.add('is-text');
        var btn = blank.querySelector('[data-drain-reset]');
        if (btn) btn.focus({ preventScroll: true });
      }
      if (!finished && t > (calm ? 700 : END + 1200)) {
        finished = true;
        cv.style.display = 'none';
        ctx.done();
        return;
      }
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);

    function onKey(e) {
      if (e.key === 'Escape') doReset();
    }
    function doReset() {
      global.dispatchEvent(new CustomEvent('fuse:reset-page'));
    }
    function onClick(e) {
      if (e.target.closest('[data-drain-reset]')) doReset();
    }
    global.addEventListener('keydown', onKey);
    blank.addEventListener('click', onClick);

    running = {
      type: 'drain',
      stop: function () {
        cancelAnimationFrame(raf);
        global.removeEventListener('keydown', onKey);
        targets.forEach(function (t) {
          if (t.saved == null) t.el.removeAttribute('style'); else t.el.setAttribute('style', t.saved);
        });
        stage.root.style.opacity = '';
        if (cv.parentNode) cv.parentNode.removeChild(cv);
        if (blank.parentNode) blank.parentNode.removeChild(blank);
        document.documentElement.classList.remove('is-drained');
        document.body.classList.remove('is-drained');
      }
    };
  }

  /* ---------- registry --------------------------------------------------- */

  var TYPES = { ants: playAnts, card: playCard, drain: playDrain };

  FUSE.Extras = {
    has: function (type) { return !!TYPES[type]; },
    register: function (type, fn) { TYPES[type] = fn; },
    play: function (type, ctx) {
      this.stop();
      var r = TYPES[type](ctx);
      if (r && r.stop) running = { type: type, stop: r.stop };
    },
    stop: function () {
      clearTimers();
      if (running) {
        running.stop();
        running = null;
      }
    },
    current: function () { return running && running.type; }
  };

  if (FUSE._extraQueue) {
    FUSE._extraQueue.forEach(function (q) { FUSE.Extras.register(q[0], q[1]); });
    FUSE._extraQueue = null;
  }
})(window);
