// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-4df8a131
/* =========================================================================
   site-tab.js — the "From a website" drawer.
   Type an address (and, optionally, a line about the business) and get
   page-hugger suggestions, a one-click apply, and a brief for an AI agent.
   A browser cannot read other sites (CORS), so a real read happens with
   tools/site-to-scene.js on the user's machine; its JSON can be pasted back.
   ========================================================================= */
(function () {
  'use strict';
  var SI = window.FUSE && FUSE.SiteIntel;
  var drawer = document.getElementById('siteStudio');
  if (!drawer || !SI) return;
  var scrim = document.getElementById('siteScrim');
  var $ = function (s) { return drawer.querySelector(s); };
  var esc = FUSE.util.esc;
  var last = null, lastInput = null;

  function open() { drawer.removeAttribute('inert'); drawer.setAttribute('aria-hidden', 'false'); drawer.classList.add('is-open'); scrim.classList.add('is-on'); setTimeout(function () { $('#stUrl').focus(); }, 300); }
  function close() { drawer.classList.remove('is-open'); scrim.classList.remove('is-on'); drawer.setAttribute('aria-hidden', 'true'); drawer.setAttribute('inert', ''); }

  function toast(msg) {
    var t = $('#stToast'); t.textContent = msg; t.classList.add('is-on');
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('is-on'); }, 3200);
  }

  function readInput() {
    return {
      url: $('#stUrl').value.trim(),
      about: $('#stAbout').value.trim(),
      title: lastInput && lastInput.title || '',
      description: lastInput && lastInput.description || '',
      text: lastInput && lastInput.text || '',
      siteName: lastInput && lastInput.siteName || '',
      themeColor: lastInput && lastInput.themeColor || ''
    };
  }

  function configFor(scene, res) {
    var cfg = FUSE.sceneToConfig(scene);
    cfg.sceneId = 'site-' + scene.id;
    cfg.sceneName = (res.brand + ' · ' + scene.name).slice(0, 40);
    if (cfg.journey) cfg.journey = { store: res.journey.store, glyph: res.journey.glyph, item: res.journey.item };
    cfg.finale.word = res.finale.word.slice(0, 24);
    cfg.finale.note = res.finale.note.slice(0, 120);
    if (['amber', 'candy', 'ice', 'emerald'].indexOf(res.palette) >= 0) cfg.finale.palette = res.palette;
    return cfg;
  }

  function run() {
    var input = readInput();
    if (!input.url && !input.about) { toast('Type a website address first.'); return; }
    var res = SI.suggest(input);
    var brand = $('#stBrand').value.trim();
    if (brand && last && brand !== last.brand) { res.brand = brand.slice(0, 16); res.journey.store = res.brand; res.finale.word = /^Fresh from/.test(res.finale.word) ? 'Fresh from ' + res.brand : res.finale.word; }
    last = res;
    var picks = res.picks.map(FUSE.getScene).filter(Boolean);
    $('#stBrand').value = res.brand;
    $('#stOut').hidden = false;
    $('#stCat').innerHTML = '<strong>' + esc(res.categoryLabel) + '</strong>' +
      (res.because.length ? '<span>spotted: ' + res.because.map(function (w) { return '<em>' + esc(w) + '</em>'; }).join(' ') + '</span>' : '<span>no strong signals, so this is a general-purpose pick. Add a line about what they do for a better match.</span>') +
      (res.alsoLooksLike ? '<span>also close to: ' + esc(res.alsoLooksLike.label) + '</span>' : '');
    $('#stPicks').innerHTML = picks.map(function (sc, i) {
      var def = FUSE.propDefs[sc.prop] || {};
      var kind = def.vertical ? 'Side strip' : def.journey ? 'Order journey' : sc.prop === 'chapters' ? 'Timeline' : 'Bottom strip';
      return '<div class="st-pick" data-id="' + esc(sc.id) + '"><div class="st-pick__art" data-backdrop="' + esc(sc.backdrop) + '">' + (FUSE.art[def.base] || '') + '</div>' +
        '<div class="st-pick__body"><small>' + (i === 0 ? 'Best match · ' : '') + kind + '</small><strong>' + esc(sc.name) + '</strong><span>' + esc(sc.blurb) + '</span>' +
        '<div class="st-pick__btns"><button type="button" class="btn btn--hot" data-apply>Show on my page</button><button type="button" class="chip" data-save>Save</button></div></div></div>';
    }).join('');
    $('#stBrief').value = SI.brief(res, input);
  }

  function findScene(btn) { return FUSE.getScene(btn.closest('.st-pick').getAttribute('data-id')); }

  function bind() {
    $('#stRun').onclick = run;
    $('#stUrl').addEventListener('keydown', function (e) { if (e.key === 'Enter') run(); });
    $('#stBrand').addEventListener('change', function () { if (last) run(); });
    $('#stPicks').addEventListener('click', function (e) {
      var a = e.target.closest('[data-apply]'), sv = e.target.closest('[data-save]');
      if (!a && !sv || !last) return;
      var scene = findScene(e.target), cfg = configFor(scene, last);
      if (a) { window.fuseApp.apply(cfg); toast('On your page. Scroll to watch it, or use ▶ Watch it play in the gallery.'); }
      else {
        var list = FUSE.store.load();
        list.unshift({ id: 'site-' + Date.now().toString(36), name: cfg.sceneName, blurb: 'From ' + (lastInput && lastInput.url || $('#stUrl').value || 'a website'), config: cfg });
        FUSE.store.save(list.slice(0, 20));
        if (window.fuseApp.renderGallery) window.fuseApp.renderGallery();
        toast('Saved under “Yours” in the gallery.');
      }
    });
    $('#stCopyBrief').onclick = function () {
      var t = $('#stBrief'); t.select();
      (navigator.clipboard ? navigator.clipboard.writeText(t.value) : Promise.reject()).then(function () { toast('Brief copied. Paste it into your AI agent.'); }, function () { document.execCommand('copy'); toast('Brief copied.'); });
    };
    $('#stCopyCmd').onclick = function () {
      var u = $('#stUrl').value.trim() || 'https://example.com';
      var cmd = 'node tools/site-to-scene.js ' + u;
      (navigator.clipboard ? navigator.clipboard.writeText(cmd) : Promise.reject()).then(function () { toast('Command copied.'); }, function () { toast(cmd); });
    };
    $('#stPaste').addEventListener('input', function () {
      var raw = $('#stPaste').value.trim(); if (!raw) return;
      try {
        var j = JSON.parse(raw), inp = j.input || j;
        lastInput = { title: inp.title || '', description: inp.description || '', text: inp.text || '', siteName: inp.siteName || '', themeColor: inp.themeColor || '', url: inp.url || '' };
        if (inp.url) $('#stUrl').value = inp.url;
        last = null; $('#stBrand').value = '';
        run(); toast('Read the page details from the script. Suggestions updated.');
      } catch (err) { /* still typing */ }
    });
    $('#stUrl').addEventListener('input', function () { lastInput = null; });
    $('#closeSite').onclick = close; scrim.onclick = close;
    ['openSite', 'openSiteMid'].forEach(function (id) { var b = document.getElementById(id); if (b) b.addEventListener('click', open); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && drawer.classList.contains('is-open')) close(); });
  }
  bind();
  FUSE.SiteTab = { open: open, close: close, run: run };
})();
