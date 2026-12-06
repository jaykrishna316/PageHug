// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-67be37cf
/* =========================================================================
   stories-ui.js — the tools above the stories:
   - upload your product pictures (up to 6), they appear on the ants and the card
   - pick the hero for each story: kid, dog, man or woman
   Choices are saved in this browser and rebuild the stories live.
   ========================================================================= */
(function (global) {
  'use strict';

  var S = global.FUSE.Story;
  var St = global.FUSE.Stories;
  var heroStore = S.store('fuse.heroes.v1');
  var STORY_IDS = ['story-ants', 'story-wakeup'];

  function heroFor(id) {
    var h = heroStore.load({}) || {};
    return h[id] || 'kid';
  }

  function setHero(id, kind) {
    var h = heroStore.load({}) || {};
    h[id] = kind;
    heroStore.save(h);
    var sec = document.getElementById(id);
    if (sec) sec.setAttribute('data-hero', kind);
    St.rebuild(id);
  }

  function drawThumbs() {
    var grid = document.getElementById('prodThumbs');
    if (!grid) return;
    var items = St.productStore.load([]) || [];
    grid.innerHTML = items.length
      ? items.map(function (it) {
          return '<span class="prod-thumb" style="background-image:url(' + S.esc(it.src) + ')"></span>';
        }).join('')
      : '<span class="hint">Using the built-in sample products.</span>';
  }

  function drawPicks() {
    document.querySelectorAll('[data-hero-pick]').forEach(function (sel) {
      sel.value = heroFor(sel.getAttribute('data-hero-pick'));
    });
  }

  function saveFiles(files) {
    var status = document.getElementById('prodStatus');
    var list = Array.prototype.slice.call(files, 0, 6);
    if (!list.length) return;
    if (status) status.textContent = 'Reading pictures…';
    Promise.all(list.map(function (f) {
      return S.readImage(f, { max: 360 }).then(function (src) {
        return { label: f.name.replace(/\.[^.]+$/, '').slice(0, 24), src: src, tint: '#ffb347', glyph: '' };
      });
    })).then(function (items) {
      St.productStore.save(items);
      St.rebuildAll();
      drawThumbs();
      if (status) status.textContent = 'Saved ' + items.length + ' picture' + (items.length > 1 ? 's' : '') + '.';
    }, function () {
      if (status) status.textContent = 'One of those files could not be read.';
    });
  }

  function init() {
    var tools = document.getElementById('storyTools');
    if (!tools) return;
    STORY_IDS.forEach(function (id) {
      var sec = document.getElementById(id);
      if (sec) sec.setAttribute('data-hero', heroFor(id));
    });
    drawThumbs();
    drawPicks();

    tools.addEventListener('change', function (e) {
      var t = e.target;
      if (t.hasAttribute('data-hero-pick')) {
        setHero(t.getAttribute('data-hero-pick'), t.value);
      } else if (t.id === 'prodFile') {
        saveFiles(t.files || []);
        t.value = '';
      }
    });

    tools.addEventListener('click', function (e) {
      if (!e.target.closest('#prodClear')) return;
      St.productStore.save([]);
      St.rebuildAll();
      drawThumbs();
      var status = document.getElementById('prodStatus');
      if (status) status.textContent = 'Back to the sample products.';
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window);
