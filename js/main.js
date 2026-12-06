// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-5c17b32a
/* =========================================================================
   main.js — wire scroll, stage, finale, gallery and builder together
   ========================================================================= */
(function () {
  'use strict';

  function $(id) { return document.getElementById(id); }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  var FUSE = window.FUSE;
  var settings = FUSE.defaultConfig();

  var stage = new FUSE.Stage($('stage'), { config: settings });
  var finale = new FUSE.Finale({
    layer: $('finale'),
    canvas: $('finaleCanvas'),
    word: document.querySelector('.finale__word'),
    wordEl: document.querySelector('[data-finale-word]'),
    rocketEl: $('finaleRocket'),
    flashEl: $('finaleFlash'),
    footerEl: $('finaleFooter'),
    stage: stage
  });

  var progress = 0;
  var maxScroll = 1;
  var ticking = false;
  var autoFired = false;
  var ready = false;
  var topbar = $('topbar');

  /* ---------- gallery -------------------------------------------------- */

  function cardMarkup(opts) {
    var cfg = opts.config;
    var def = FUSE.propDefs[cfg.prop] || {};
    var back = FUSE.backdropDefs[cfg.backdrop] || {};
    var art = FUSE.art[def.base] || '';
    if (cfg.chapters && cfg.chapters.length) {
      art = '<span class="scene-card__glyphs">' + cfg.chapters.map(function (c) { return esc(c.hero || c.glyph); }).join('<i>›</i>') + '</span>';
    }
    var hero = cfg.character.kind;
    var attrs = opts.custom
      ? 'data-custom-id="' + esc(opts.id) + '"'
      : 'data-scene-id="' + esc(opts.id) + '"';
    return '<button class="scene-card' + (opts.active ? ' is-on' : '') + '" type="button" ' + attrs + '>' +
      '<span class="scene-card__art" data-backdrop="' + esc(cfg.backdrop) + '">' +
        '<span class="scene-card__sky"></span>' +
        '<span class="scene-card__prop">' + art + '</span>' +
        '<span class="scene-card__badge">' + esc(cfg.finale.type) + '</span>' +
        '<span class="scene-card__play" title="Apply and watch it play" aria-hidden="true">▶</span>' +
        (opts.custom ? '<span class="scene-card__saved">yours</span>' : '') +
      '</span>' +
      '<span class="scene-card__body">' +
        '<strong>' + esc(opts.name) + '</strong>' +
        '<small>' + esc(opts.blurb) + '</small>' +
        '<span class="scene-card__meta">' + esc(back.label || cfg.backdrop) + ' · ' + esc(hero) + '</span>' +
      '</span>' +
    '</button>';
  }

  var SHELVES = [
    ['classic', 'The classics', 'Run along the bottom strip: a kid, a prop, a payoff.'],
    ['stories', 'Stories', 'A short story told as you scroll. Each one is storyboarded into beats and ends on its payoff.'],
    ['products', 'Show your products', 'Finales that hand your product pictures to the visitor.'],
    ['journeys', 'Order journeys', 'Phone, store, driver, doorstep. Great for delivery and retail.'],
    ['edge', 'Down the side of the page', 'Vertical huggers that live on the page edge and come down as you scroll.'],
    ['timeline', 'Timelines', 'Three or four chapters, each with its own picture and backdrop.'],
    ['takeover', 'Page takeovers', 'The one finale that is allowed to take the whole page.'],
    ['yours', 'Yours', 'Scenes you saved from the builder.']
  ];

  function groupOf(scene, cfg) {
    if (scene.group) return scene.group;
    var def = FUSE.propDefs[cfg.prop] || {};
    if (def.vertical) return 'edge';
    if (def.journey) return 'journeys';
    if (cfg.chapters && cfg.chapters.length) return 'timeline';
    var t = cfg.finale.type;
    if (t === 'drain') return 'takeover';
    if (t === 'ants' || t === 'card' || t === 'throw') return 'products';
    return 'classic';
  }

  function renderGallery() {
    var grid = $('sceneGrid');
    if (!grid) return;
    var active = settings.sceneId;
    var buckets = {};
    FUSE.scenes.forEach(function (scene) {
      var cfg = FUSE.sceneToConfig(scene);
      var g = groupOf(scene, cfg);
      (buckets[g] = buckets[g] || []).push(cardMarkup({
        config: cfg, id: scene.id, name: scene.name, blurb: scene.blurb, active: scene.id === active
      }));
    });
    var custom = FUSE.store.load();
    custom.forEach(function (item) {
      var cfg = FUSE.normalizeConfig(item.config);
      (buckets.yours = buckets.yours || []).push(cardMarkup({
        config: cfg, id: item.id, name: item.name, blurb: item.blurb || 'Your saved scene', active: item.id === active, custom: true
      }));
    });

    var html = '<div class="nowplaying" id="nowPlaying"></div>';
    SHELVES.forEach(function (sh) {
      var cards = buckets[sh[0]];
      if (!cards || !cards.length) return;
      html += '<section class="shelf" data-shelf="' + sh[0] + '">' +
        '<header class="shelf__head"><div><h3>' + esc(sh[1]) + '</h3><p>' + esc(sh[2]) + '</p></div>' +
        '<div class="shelf__nav"><button type="button" data-shelf-dir="-1" aria-label="Scroll left">‹</button><button type="button" data-shelf-dir="1" aria-label="Scroll right">›</button></div></header>' +
        '<div class="shelf__row">' + cards.join('') + '</div></section>';
    });
    grid.innerHTML = html;
    var count = $('sceneCount');
    if (count) count.textContent = (FUSE.scenes.length + custom.length);
    renderNowPlaying();
  }

  /* ---------- now playing + watch-it-play ------------------------------ */
  var demoRaf = 0;
  function allIds() {
    return FUSE.scenes.map(function (s) { return s.id; });
  }
  function renderNowPlaying() {
    var el = $('nowPlaying'); if (!el) return;
    el.innerHTML =
      '<div class="nowplaying__info"><span class="nowplaying__dot"></span><div><small>Now on your page</small><strong>' + esc(settings.sceneName || 'Custom scene') + '</strong></div></div>' +
      '<div class="nowplaying__ctl">' +
        '<button type="button" data-np="prev" aria-label="Previous scene">⏮</button>' +
        '<button type="button" class="nowplaying__play" data-np="play">' + (demoRaf ? '■ Stop' : '▶ Watch it play') + '</button>' +
        '<button type="button" data-np="next" aria-label="Next scene">⏭</button>' +
        '<button type="button" class="nowplaying__embed" data-np="embed">&lt;/&gt; Put it on my site</button>' +
      '</div>';
  }
  function step(dir) {
    var ids = allIds(), i = ids.indexOf(settings.sceneId);
    var scene = FUSE.getScene(ids[(i + dir + ids.length) % ids.length]);
    if (scene) loadScene(scene);
    var card = document.querySelector('.scene-card.is-on');
    if (card && card.scrollIntoView) card.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }
  function stopDemo() {
    if (!demoRaf) return;
    cancelAnimationFrame(demoRaf); demoRaf = 0;
    renderNowPlaying();
  }
  function watch() {
    if (demoRaf) { stopDemo(); return; }
    measure();
    var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    var from = 0, to = max * 0.985, dur = 11000, t0 = 0;
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    resetAll();
    function tick(ts) {
      if (!t0) t0 = ts;
      var u = Math.min(1, (ts - t0) / dur);
      window.scrollTo({ top: from + (to - from) * u, left: 0, behavior: 'instant' });
      if (u < 1) demoRaf = requestAnimationFrame(tick);
      else { demoRaf = 0; renderNowPlaying(); }
    }
    demoRaf = requestAnimationFrame(tick);
    renderNowPlaying();
  }
  /* ---------- embed code ---------------------------------------------- */
  function openEmbed() {
    var dlg = $('embedDlg'); if (!dlg) return;
    var skipped = 0;
    var cfg = JSON.parse(JSON.stringify(settings));
    (function strip(o) {
      Object.keys(o || {}).forEach(function (k) {
        if (typeof o[k] === 'string' && o[k].indexOf('data:') === 0) { o[k] = ''; skipped++; }
        else if (o[k] && typeof o[k] === 'object') strip(o[k]);
      });
    })(cfg);
    var prods = FUSE.products.list().map(function (p) {
      var out = { label: p.label || '' };
      if (p.src && /^https?:/i.test(p.src)) out.src = p.src; else { out.glyph = p.glyph || '★'; out.tint = p.tint || '#ffb347'; if (p.src) skipped++; }
      return out;
    });
    var attr = function (o) { return JSON.stringify(o).replace(/&/g, '&amp;').replace(/'/g, '&#39;'); };
    var src = new URL('js/embed.js', location.href).href;
    var code = '<script src="' + src + '"\n  data-scene="' + (settings.sceneId || 'rocket') + '"\n  data-config=\'' + attr(cfg) + '\'\n  data-products=\'' + attr(prods) + '\'\n  async><' + '/script>';
    $('embedCode').value = code;
    $('embedNote').textContent = skipped
      ? skipped + ' uploaded picture(s) can\'t travel inside a snippet. Host them and use image links instead (they were swapped for placeholders).'
      : 'Add this just before </body> on any page. The address above must be where you host this folder.';
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  }
  var embedDlg = $('embedDlg');
  if (embedDlg) {
    $('embedClose').addEventListener('click', function () { embedDlg.close ? embedDlg.close() : embedDlg.removeAttribute('open'); });
    $('embedCopy').addEventListener('click', function () {
      var t = $('embedCode'); t.select();
      var done = function () { $('embedCopy').textContent = 'Copied ✓'; setTimeout(function () { $('embedCopy').textContent = 'Copy'; }, 1600); };
      if (navigator.clipboard) navigator.clipboard.writeText(t.value).then(done, function () { document.execCommand('copy'); done(); }); else { document.execCommand('copy'); done(); }
    });
  }

  ['wheel', 'touchstart', 'keydown'].forEach(function (ev) {
    window.addEventListener(ev, function () { if (demoRaf) stopDemo(); }, { passive: true });
  });

  function markActive() {
    renderNowPlaying();
    var grid = $('sceneGrid');
    if (!grid) return;
    grid.querySelectorAll('.scene-card').forEach(function (card) {
      var id = card.getAttribute('data-scene-id') || card.getAttribute('data-custom-id');
      card.classList.toggle('is-on', id === settings.sceneId);
    });
  }

  function loadScene(scene) {
    applyConfig(FUSE.sceneToConfig(scene));
  }

  function loadCustom(id) {
    var list = FUSE.store.load();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) {
        applyConfig(list[i].config);
        return;
      }
    }
  }

  function applyConfig(cfg) {
    finale.reset();
    stage.reset();
    var next = FUSE.normalizeConfig(cfg);
    Object.keys(next).forEach(function (k) { settings[k] = next[k]; });
    stage.setConfig(settings);
    stage.setProgress(progress);
    autoFired = progress >= settings.timing.finaleAt;
    syncChrome();
    builder.sync();
    markActive();
  }

  function syncChrome() {
    var label = $('fireNowLabel');
    if (label) label.textContent = 'Play the finale';
    document.body.setAttribute('data-scene', settings.sceneId || 'custom');
  }

  var grid = $('sceneGrid');
  if (grid) {
    grid.addEventListener('click', function (e) {
      var arrow = e.target.closest('[data-shelf-dir]');
      if (arrow) {
        var row = arrow.closest('.shelf').querySelector('.shelf__row');
        row.scrollBy({ left: Number(arrow.getAttribute('data-shelf-dir')) * Math.round(row.clientWidth * 0.85), behavior: 'smooth' });
        return;
      }
      var np = e.target.closest('[data-np]');
      if (np) {
        var a = np.getAttribute('data-np');
        if (a === 'prev') step(-1); else if (a === 'next') step(1); else if (a === 'embed') openEmbed(); else watch();
        return;
      }
      var card = e.target.closest('[data-scene-id], [data-custom-id]');
      if (!card) return;
      var sceneId = card.getAttribute('data-scene-id');
      if (sceneId) {
        var scene = FUSE.getScene(sceneId);
        if (scene) loadScene(scene);
        if (e.target.closest('.scene-card__play')) setTimeout(watch, 80);
        return;
      }
      loadCustom(card.getAttribute('data-custom-id'));
      if (e.target.closest('.scene-card__play')) setTimeout(watch, 80);
    });
  }

  /* ---------- builder --------------------------------------------------- */

  var builder = new FUSE.Builder({
    settings: settings,
    onChange: function (s) {
      stage.setConfig(s);
      stage.setProgress(progress);
      syncChrome();
    },
    onPlay: function () {
      fire(true);
    },
    onReset: function () {
      resetAll();
      stage.setProgress(0);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    onScene: function () {
      syncChrome();
      markActive();
    },
    onSaved: function () {
      renderGallery();
    }
  });

  /* ---------- finale ---------------------------------------------------- */

  function fire(isManual) {
    if (finale.isPlaying()) return;
    if (finale.isActive()) {
      finale.reset();
      stage.reset();
    }
    if (isManual) autoFired = false;
    stage.setProgress(progress);
    stage.celebrate();
    finale.play(settings);
  }

  function replay() {
    finale.reset();
    stage.reset();
    stage.setProgress(progress);
    setTimeout(function () {
      stage.celebrate();
      finale.play(settings);
    }, 90);
  }

  function resetAll() {
    finale.reset();
    stage.reset();
    autoFired = false;
    stage.setProgress(progress);
  }

  /* the drained page's "Reset" button: bring everything back and start over */
  window.addEventListener('fuse:reset-page', function () {
    resetAll();
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    progress = 0;
    stage.setProgress(0);
    update();
  });

  var fireNow = $('fireNow');
  if (fireNow) {
    fireNow.addEventListener('click', function () {
      if (finale.isPlaying()) return;
      if (finale.isActive() && !finale.isPlaying()) replay();
      else fire(true);
    });
  }

  var replayBtn = $('replayFinale');
  if (replayBtn) replayBtn.addEventListener('click', replay);

  /* ---------- scroll ---------------------------------------------------- */

  function measure() {
    maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  }

  function update() {
    ticking = false;
    var y = window.scrollY || window.pageYOffset || 0;
    maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    progress = clamp(y / maxScroll, 0, 1);
    stage.setProgress(progress);
    if (topbar) topbar.classList.toggle('is-stuck', y > 24);

    var trigger = settings.timing.finaleAt;

    if (ready && !autoFired && document.body.getAttribute('data-view') === 'templates' && progress >= trigger && !finale.isPlaying() && !finale.isActive()) {
      autoFired = true;
      fire(false);
    }

    if (finale.isActive() && !finale.isPlaying() && progress < trigger - 0.06) {
      finale.reset();
      stage.reset();
      autoFired = false;
    }
  }

  function onScroll() {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () {
    measure();
    update();
  });
  if (window.ResizeObserver) {
    new ResizeObserver(function () {
      measure();
      update();
    }).observe(document.body);
  }
  window.addEventListener('load', function () {
    measure();
    update();
  });

  /* ---------- cast previews -------------------------------------------- */

  document.querySelectorAll('[data-art]').forEach(function (el) {
    var kind = el.getAttribute('data-art');
    if (!FUSE.art[kind]) return;
    el.innerHTML = FUSE.art[kind];
  });
  document.querySelectorAll('[data-art-state]').forEach(function (el) {
    var state = el.getAttribute('data-art-state');
    var art = el.querySelector('svg');
    if (art) art.setAttribute('data-state', state);
  });
  var runPreview = document.querySelector('[data-art="kid"] .kid');
  if (runPreview) runPreview.setAttribute('data-state', 'run');

  /* ---------- code sample ---------------------------------------------- */

  var copyBtn = $('copyCode');
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      var text = document.querySelector('.code').innerText;
      var flash = function () {
        var old = copyBtn.textContent;
        copyBtn.textContent = 'copied ✓';
        setTimeout(function () { copyBtn.textContent = old; }, 1500);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(flash, flash);
      } else {
        flash();
      }
    });
  }

  /* ---------- boot ------------------------------------------------------ */

  renderGallery();
  syncChrome();
  builder.sync();
  measure();
  update();

  function settle() {
    measure();
    update();
    ready = true;
  }

  window.addEventListener('load', function () {
    measure();
    update();
    setTimeout(settle, 400);
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      measure();
      update();
      setTimeout(settle, 250);
    });
  }

  setTimeout(settle, 1400);

  if (window.location.hash === '#bottom') {
    setTimeout(function () {
      measure();
      update();
    }, 300);
  }

  /* public handle — handy for tinkering in the console */
  window.fuseApp = {
    stage: stage,
    finale: finale,
    builder: builder,
    settings: settings,
    fire: function () { fire(true); },
    reset: resetAll,
    apply: function (cfg) { applyConfig(cfg); },
    scenes: FUSE.scenes,
    loadScene: loadScene,
    renderGallery: renderGallery
  };
})();
