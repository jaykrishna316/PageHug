// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-bac84bdc
/* =========================================================================
   stories-wakeup.js — the kid wakes, walks to the fireplace, opens a present
   The present is a card with your product pictures on it.
   ========================================================================= */
(function (global) {
  'use strict';

  var S = global.FUSE.Story;
  var St = global.FUSE.Stories;
  var clamp = S.clamp, lerp = S.lerp, esc = S.esc;

  function build(sec) {
    var hero = sec.querySelector('[data-wake-hero]');
    if (hero) hero.innerHTML = S.heroMarkup({ kind: sec.getAttribute('data-hero') || 'kid' });
    var list = St.products().slice(0, 3);
    var tiles = sec.querySelector('[data-wake-tiles]');
    if (tiles) {
      tiles.innerHTML = list.map(function (item) {
        return '<div class="sx-card__tile" style="' + St.tileStyle(item) + '">' + St.tileInner(item) + '</div>';
      }).join('');
    }
    sec._hero = hero;
    sec._gift = sec.querySelector('[data-wake-gift]');
    sec._card = sec.querySelector('[data-wake-card]');
    sec._caption = sec.querySelector('[data-wake-caption]');
    sec._zzz = sec.querySelector('[data-wake-zzz]');
  }

  function update(p, sec) {
    var hero = sec._hero;
    if (!hero) return;

    /* the hero: asleep in bed → sits up → walks to the fireplace → bends to the gift */
    var sit = S.easeInOut(clamp((p - 0.1) / 0.1, 0, 1));
    var walk = S.easeInOut(clamp((p - 0.2) / 0.26, 0, 1));
    var bend = clamp((p - 0.44) / 0.06, 0, 1);
    var x = lerp(13, 51, walk);
    hero.style.left = x + '%';
    hero.style.setProperty('--sit', sit.toFixed(3));
    hero.style.setProperty('--bend', bend.toFixed(3));
    hero.classList.toggle('is-walking', p >= 0.2 && p < 0.46);
    hero.classList.toggle('is-asleep', p < 0.1);

    /* the present appears in front of the fireplace, then the lid lifts */
    var appear = S.easeOut(clamp((p - 0.46) / 0.1, 0, 1));
    var lid = S.easeInOut(clamp((p - 0.62) / 0.1, 0, 1));
    var gift = sec._gift;
    if (gift) {
      gift.style.setProperty('--appear', appear.toFixed(3));
      gift.style.setProperty('--lid', lid.toFixed(3));
    }

    /* the card rises out of the box */
    var rise = S.easeOut(clamp((p - 0.7) / 0.18, 0, 1));
    if (sec._card) sec._card.style.setProperty('--rise', rise.toFixed(3));

    if (sec._zzz) sec._zzz.classList.toggle('is-on', p < 0.1);

    if (sec._caption) {
      var text = p < 0.1 ? 'Shh… still asleep'
        : p < 0.2 ? 'Morning! Up we get'
        : p < 0.46 ? 'Off to the fireplace'
        : p < 0.62 ? 'Something is waiting for you'
        : p < 0.7 ? 'Let’s open it'
        : 'A card full of ideas';
      if (sec._caption.textContent !== text) sec._caption.textContent = text;
    }
  }

  function init() {
    var sec = document.getElementById('story-wakeup');
    if (!sec) return;
    St.register(sec, { build: build, update: update });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window);
