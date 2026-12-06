// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-47ade184
/* =========================================================================
   scenes-extra.js — the second batch of scenes for the bottom strip
     Ant Parade   : kick the anthill, ants carry your product pictures out
     Morning Gift : wake up, walk to the fireplace, open a present (a card)
     Plug Pull    : pull the plug, the whole page drains away
     Timeline     : 3–4 chapters in the strip, each with text, a prop and a
                    background window of its own (life, dog, brand…)
   Everything here plugs into the same catalogue the first six use:
   FUSE.propDefs / backdropDefs / scenes / art / actionDefs.
   ========================================================================= */
(function (global) {
  'use strict';

  var FUSE = global.FUSE;
  var U = FUSE.util;

  /* ---------- product pictures (shared by the ants and the card) ------- */

  var productStore = U.store('fuse.products.v1');
  var SAMPLE = [
    { label: 'Cold brew', glyph: '🥤', tint: '#ffb347' },
    { label: 'Sneakers', glyph: '👟', tint: '#7ae7ff' },
    { label: 'Headphones', glyph: '🎧', tint: '#ff8fab' },
    { label: 'Coffee', glyph: '☕', tint: '#7cf5a5' },
    { label: 'Chocolate', glyph: '🍫', tint: '#c77dff' },
    { label: 'Skincare', glyph: '🧴', tint: '#ffd166' }
  ];

  var products = {
    sample: SAMPLE,
    override: null,
    set: function (items) { products.override = Array.isArray(items) && items.length ? items.slice(0, 6) : null; },
    list: function () {
      if (products.override) return products.override;
      var saved = productStore.load([]);
      return (Array.isArray(saved) && saved.length) ? saved.slice(0, 6) : SAMPLE;
    },
    custom: function () {
      var saved = productStore.load([]);
      return Array.isArray(saved) ? saved : [];
    },
    save: function (items) { return productStore.save((items || []).slice(0, 6)); },
    clear: function () { return productStore.save([]); },
    /* a tile = one product picture, or a glyph on a tinted card */
    tile: function (item, cls) {
      var style = item.src
        ? 'background-image:url(' + U.esc(item.src) + ')'
        : 'background:linear-gradient(150deg,' + U.esc(item.tint || '#ffb347') + ',rgba(255,255,255,.18))';
      return '<span class="' + (cls || 'ptile') + '" style="' + style + '" title="' + U.esc(item.label || '') + '">' +
        (item.src ? '' : '<b>' + U.esc(item.glyph || '★') + '</b>') + '</span>';
    }
  };
  FUSE.products = products;

  /* ---------- art: anthill, present, drain ----------------------------- */

  var ANTHILL = `
<svg class="anthill" viewBox="0 0 220 150" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="fz-hill" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#b9824f"/><stop offset=".6" stop-color="#8a5a34"/><stop offset="1" stop-color="#5f3b22"/>
    </linearGradient>
    <radialGradient id="fz-hole" cx=".5" cy=".4" r=".6">
      <stop offset="0" stop-color="#0c0704"/><stop offset="1" stop-color="#2b1809"/>
    </radialGradient>
  </defs>
  <ellipse cx="110" cy="142" rx="96" ry="8" fill="#04070e" opacity=".5"/>
  <g class="anthill__mound">
    <path d="M12 140Q26 108 58 96T96 54Q110 30 124 54T162 96Q194 108 208 140Z" fill="url(#fz-hill)"/>
    <path d="M40 124q20-16 44-16M138 112q24 4 40 20M96 72q14-12 30 0" stroke="#d9a671" stroke-opacity=".35" stroke-width="3" fill="none" stroke-linecap="round"/>
    <g fill="#d9a671" opacity=".55">
      <circle cx="70" cy="118" r="3"/><circle cx="150" cy="122" r="2.6"/><circle cx="104" cy="104" r="2.2"/>
      <circle cx="44" cy="134" r="2.4"/><circle cx="178" cy="130" r="2.8"/>
    </g>
  </g>
  <g class="anthill__hole">
    <ellipse cx="110" cy="48" rx="19" ry="9" fill="url(#fz-hole)"/>
    <ellipse cx="110" cy="45" rx="19" ry="8" fill="none" stroke="#d9a671" stroke-opacity=".5" stroke-width="2"/>
  </g>
  <g class="anthill__grass" fill="none" stroke="#5fae5a" stroke-width="3" stroke-linecap="round">
    <path d="M8 142q2-14-4-20M16 142q-1-12 6-18M204 142q3-14 10-18M212 142q-1-10 4-14"/>
  </g>
  <g class="anthill__ants" fill="#1b1410">
    <ellipse cx="48" cy="140" rx="3.2" ry="2"/><circle cx="52" cy="139.2" r="1.7"/>
    <ellipse cx="170" cy="141" rx="3.2" ry="2"/><circle cx="174" cy="140.2" r="1.7"/>
  </g>
</svg>`;

  var PRESENT = `
<svg class="present" viewBox="0 0 180 160" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="fz-gift" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ff7a9c"/><stop offset="1" stop-color="#e0446f"/>
    </linearGradient>
    <linearGradient id="fz-gift-lid" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ff93b0"/><stop offset="1" stop-color="#e9557f"/>
    </linearGradient>
    <linearGradient id="fz-ribbon" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#ffe08a"/><stop offset=".5" stop-color="#fff3c4"/><stop offset="1" stop-color="#ffc94d"/>
    </linearGradient>
    <radialGradient id="fz-gift-glow" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="#fff6c8" stop-opacity=".95"/><stop offset="1" stop-color="#ffd166" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <ellipse cx="90" cy="152" rx="72" ry="7" fill="#04070e" opacity=".5"/>
  <circle class="present__glow" cx="90" cy="76" r="62" fill="url(#fz-gift-glow)" opacity="0"/>
  <rect x="28" y="72" width="124" height="78" rx="8" fill="url(#fz-gift)"/>
  <rect x="79" y="72" width="22" height="78" fill="url(#fz-ribbon)"/>
  <path d="M28 106h124" stroke="#000" stroke-opacity=".08" stroke-width="2"/>
  <g class="present__lid">
    <rect x="20" y="50" width="140" height="28" rx="8" fill="url(#fz-gift-lid)"/>
    <rect x="79" y="50" width="22" height="28" fill="url(#fz-ribbon)"/>
    <path d="M90 50C74 22 44 28 52 44c6 10 26 8 38 6z" fill="url(#fz-ribbon)"/>
    <path d="M90 50C106 22 136 28 128 44c-6 10-26 8-38 6z" fill="url(#fz-ribbon)"/>
    <path d="M52 44c8-10 24-8 38 6M128 44c-8-10-24-8-38 6" stroke="#d9a62d" stroke-opacity=".5" stroke-width="2" fill="none"/>
    <circle cx="90" cy="50" r="7" fill="#ffc94d"/>
  </g>
  <g class="present__stars" fill="#ffe08a" opacity="0">
    <path d="M40 40l2.4 6 6 2.4-6 2.4-2.4 6-2.4-6-6-2.4 6-2.4z"/>
    <path d="M142 34l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/>
    <path d="M90 10l2.4 6 6 2.4-6 2.4-2.4 6-2.4-6-6-2.4 6-2.4z"/>
  </g>
</svg>`;

  var DRAIN = `
<svg class="drain" viewBox="0 0 260 110" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="fz-chrome" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#f4f8fc"/><stop offset=".5" stop-color="#b8c6d6"/><stop offset="1" stop-color="#7b8ba0"/>
    </linearGradient>
    <radialGradient id="fz-hole2" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="#02070c"/><stop offset=".7" stop-color="#0a1824"/><stop offset="1" stop-color="#1b3446"/>
    </radialGradient>
  </defs>
  <ellipse cx="130" cy="98" rx="104" ry="8" fill="#04070e" opacity=".35"/>
  <ellipse cx="130" cy="82" rx="98" ry="24" fill="url(#fz-chrome)"/>
  <ellipse cx="130" cy="80" rx="86" ry="19" fill="#a9b9ca"/>
  <ellipse cx="130" cy="82" rx="66" ry="14" fill="url(#fz-hole2)"/>
  <g class="drain__swirl" fill="none" stroke="#7ae7ff" stroke-linecap="round" opacity="0">
    <ellipse cx="130" cy="82" rx="58" ry="12" stroke-width="2" stroke-dasharray="26 18"/>
    <ellipse cx="130" cy="82" rx="38" ry="8" stroke-width="2" stroke-dasharray="18 12"/>
    <ellipse cx="130" cy="82" rx="18" ry="4" stroke-width="2" stroke-dasharray="10 8"/>
  </g>
  <g class="drain__plug">
    <ellipse cx="130" cy="78" rx="30" ry="9" fill="#2a8fbd"/>
    <ellipse cx="130" cy="74" rx="30" ry="9" fill="#46b8e6"/>
    <ellipse cx="130" cy="72" rx="12" ry="4" fill="#9be0f7"/>
    <circle class="drain__ring" cx="130" cy="66" r="7" fill="none" stroke="#dfe9f2" stroke-width="3"/>
  </g>
  <path class="drain__chain" d="M130 66Q168 30 214 44" stroke="#c9d6e3" stroke-width="2.4" fill="none" stroke-dasharray="4 3" stroke-linecap="round"/>
  <circle cx="214" cy="44" r="4" fill="#c9d6e3"/>
</svg>`;

  FUSE.art.anthill = ANTHILL;
  FUSE.art.present = PRESENT;
  FUSE.art.drain = DRAIN;

  /* ---------- backdrops ------------------------------------------------- */

  var seed = 7;
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  function between(a, b) { return a + rnd() * (b - a); }

  function meadow() {
    seed = 21;
    var flowers = '';
    var cols = ['#ffd166', '#ff8fab', '#c77dff', '#fff3c4'];
    for (var i = 0; i < 36; i++) {
      flowers += '<circle cx="' + between(0, 1200).toFixed(0) + '" cy="' + between(300, 330).toFixed(0) +
        '" r="' + between(1.6, 3.4).toFixed(1) + '" fill="' + cols[i % 4] + '" opacity=".75"/>';
    }
    var blades = '';
    for (var b = 0; b < 70; b++) {
      var x = between(0, 1200), h = between(8, 20);
      blades += '<path d="M' + x.toFixed(0) + ' 304q' + between(-4, 4).toFixed(0) + ' -' + (h / 2).toFixed(0) + ' ' +
        between(-6, 6).toFixed(0) + ' -' + h.toFixed(0) + '" stroke="#2f6b46" stroke-width="2" fill="none" stroke-linecap="round"/>';
    }
    return `
<div class="scenery scenery--meadow" data-backdrop="meadow" aria-hidden="true">
  <svg class="scenery__svg" viewBox="0 0 1200 340" preserveAspectRatio="xMidYMax slice">
    <defs>
      <linearGradient id="mea-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#1c2347"/><stop offset=".5" stop-color="#7a4a6a"/><stop offset="1" stop-color="#f3a46a"/>
      </linearGradient>
      <radialGradient id="mea-sun" cx=".5" cy=".5" r=".5">
        <stop offset="0" stop-color="#fff0c4"/><stop offset=".35" stop-color="#ffc47a" stop-opacity=".9"/><stop offset="1" stop-color="#ff9a5c" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="mea-g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b6b4c"/><stop offset="1" stop-color="#1f3d2e"/></linearGradient>
      <linearGradient id="mea-g2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a5239"/><stop offset="1" stop-color="#16301f"/></linearGradient>
    </defs>
    <rect width="1200" height="340" fill="url(#mea-sky)"/>
    <circle cx="300" cy="226" r="150" fill="url(#mea-sun)"/>
    <circle cx="300" cy="230" r="34" fill="#fff0c4" opacity=".92"/>
    <path d="M0 262q150-46 300-18t300-20 300 22 300-12v100H0z" fill="url(#mea-g1)" opacity=".9"/>
    <g opacity=".85">
      <rect x="520" y="196" width="6" height="64" fill="#2a2036"/>
      <g transform="translate(523 200)"><path d="M0 0L-44 -10 -40 -16z M0 0L10 -46 16 -42z M0 0L44 10 40 16z M0 0L-10 46 -16 42z" fill="#3a2d4a"/></g>
      <path d="M506 262l17-66 17 66z" fill="#2a2036" opacity=".9"/>
    </g>
    <path d="M0 296q180-30 380-8t340 6 300-14 180 8v66H0z" fill="url(#mea-g2)"/>
    ${blades}
    ${flowers}
    <path d="M0 300q300 8 560-4t640 4" stroke="#b78a52" stroke-opacity=".35" stroke-width="10" fill="none" stroke-dasharray="2 14" stroke-linecap="round"/>
    <rect x="0" y="300" width="1200" height="40" fill="#16301f" opacity=".7"/>
  </svg>
</div>`;
  }

  var BED = `
<svg viewBox="0 0 260 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="fz-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a5a3c"/><stop offset="1" stop-color="#5b3a26"/></linearGradient>
    <linearGradient id="fz-mat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4ead9"/><stop offset="1" stop-color="#d8c8ae"/></linearGradient>
  </defs>
  <rect x="6" y="14" width="16" height="98" rx="6" fill="url(#fz-wood)"/>
  <rect x="236" y="48" width="14" height="64" rx="5" fill="url(#fz-wood)"/>
  <rect x="14" y="70" width="228" height="26" rx="8" fill="url(#fz-mat)"/>
  <rect x="14" y="88" width="228" height="12" rx="4" fill="url(#fz-wood)"/>
  <rect x="26" y="52" width="58" height="26" rx="12" fill="#fff9ee"/>
  <rect x="20" y="104" width="10" height="10" fill="#4a2f1f"/><rect x="226" y="104" width="10" height="10" fill="#4a2f1f"/>
</svg>`;

  var FIREPLACE = `
<svg viewBox="0 0 240 190" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="fz-brick" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8e4a3a"/><stop offset="1" stop-color="#5a2e26"/></linearGradient>
    <radialGradient id="fz-fire-glow" cx=".5" cy=".8" r=".7"><stop offset="0" stop-color="#ffb347" stop-opacity=".9"/><stop offset="1" stop-color="#ff6b35" stop-opacity="0"/></radialGradient>
    <pattern id="fz-bricks" width="30" height="16" patternUnits="userSpaceOnUse">
      <rect width="30" height="16" fill="none"/><path d="M0 .5h30M0 8.5h30M15 .5v8M0 8.5v8M30 8.5v8" stroke="#3b1e19" stroke-opacity=".55" stroke-width="1.4"/>
    </pattern>
  </defs>
  <rect x="14" y="30" width="212" height="160" fill="url(#fz-brick)"/>
  <rect x="14" y="30" width="212" height="160" fill="url(#fz-bricks)"/>
  <rect x="4" y="18" width="232" height="18" rx="4" fill="#caa57a"/>
  <rect x="4" y="30" width="232" height="6" fill="#8d6c47" opacity=".6"/>
  <path d="M52 190V92q0-30 68-30t68 30v98z" fill="#0d0706"/>
  <ellipse cx="120" cy="170" rx="62" ry="40" fill="url(#fz-fire-glow)"/>
  <g class="fireplace__fire">
    <path class="fireplace__flame fireplace__flame--a" d="M96 186q-14-30 6-52 4 18 14 22 4-26 12-40 6 24 20 34 14 14 4 36z" fill="#ff7a3c"/>
    <path class="fireplace__flame fireplace__flame--b" d="M106 186q-8-20 6-36 4 12 10 14 4-16 10-26 5 16 12 22 8 10 2 26z" fill="#ffc15a"/>
    <path class="fireplace__flame fireplace__flame--c" d="M118 186q-4-12 4-22 3 8 7 9 3-9 6-14 3 9 6 12 4 6 1 15z" fill="#fff2b8"/>
  </g>
  <path d="M70 190l22-8 18 8 20-8 20 8 18-8 22 8" stroke="#3a2418" stroke-width="7" stroke-linecap="round" fill="none"/>
  <g>
    <path d="M30 40q0 20-4 30 10 2 20 0-4-10-2-30z" fill="#d94a52"/><rect x="26" y="34" width="22" height="8" rx="3" fill="#fff"/>
    <path d="M196 40q0 20-4 30 10 2 20 0-4-10-2-30z" fill="#3aa56a"/><rect x="192" y="34" width="22" height="8" rx="3" fill="#fff"/>
  </g>
</svg>`;

  function living() {
    return `
<div class="scenery scenery--living" data-backdrop="living" aria-hidden="true">
  <svg class="scenery__svg" viewBox="0 0 1200 340" preserveAspectRatio="xMidYMax slice">
    <defs>
      <linearGradient id="liv-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1b30"/><stop offset="1" stop-color="#3a2330"/></linearGradient>
      <linearGradient id="liv-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a3a28"/><stop offset="1" stop-color="#2b1a12"/></linearGradient>
      <linearGradient id="liv-win" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a2a55"/><stop offset="1" stop-color="#4b5f9a"/></linearGradient>
      <radialGradient id="liv-glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffb347" stop-opacity=".38"/><stop offset="1" stop-color="#ff7a3c" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="1200" height="340" fill="url(#liv-wall)"/>
    <rect y="196" width="1200" height="106" fill="#2f1c24"/>
    <path d="M0 196h1200" stroke="#6b4a3a" stroke-width="5"/>
    <g stroke="#3d2630" stroke-width="2" opacity=".8"><path d="M120 204v90M300 204v90M480 204v90M660 204v90M840 204v90M1020 204v90M1180 204v90"/></g>
    <g>
      <rect x="330" y="40" width="130" height="120" rx="6" fill="#4a3040"/>
      <rect x="340" y="50" width="110" height="100" fill="url(#liv-win)"/>
      <circle cx="420" cy="80" r="14" fill="#fff3d8" opacity=".9"/>
      <g fill="#fff" opacity=".8"><circle cx="360" cy="70" r="1.6"/><circle cx="388" cy="100" r="1.4"/><circle cx="430" cy="124" r="1.6"/><circle cx="366" cy="128" r="1.2"/></g>
      <path d="M395 50v100M340 100h110" stroke="#4a3040" stroke-width="5"/>
      <path d="M320 40q10 60 0 120M470 40q-10 60 0 120" stroke="#8d3a52" stroke-width="16" opacity=".75" stroke-linecap="round"/>
    </g>
    <g opacity=".85">
      <rect x="560" y="56" width="70" height="52" rx="4" fill="#3a2630" stroke="#8d6c47" stroke-width="4"/>
      <path d="M568 100l18-20 14 12 12-16 14 24z" fill="#3b6b4c" opacity=".8"/><circle cx="610" cy="74" r="6" fill="#ffc47a"/>
    </g>
    <ellipse cx="800" cy="250" rx="360" ry="120" fill="url(#liv-glow)"/>
    <rect x="0" y="298" width="1200" height="42" fill="url(#liv-floor)"/>
    <path d="M0 298h1200" stroke="#ffb347" stroke-opacity=".16" stroke-width="1.5"/>
    <path d="M160 316h520" stroke="#8d3a52" stroke-width="22" stroke-linecap="round" opacity=".55"/>
  </svg>
  <div class="scenery__bed">${BED}</div>
  <div class="scenery__fireplace">${FIREPLACE}</div>
</div>`;
  }

  function bath() {
    seed = 33;
    var bubbles = '';
    for (var i = 0; i < 26; i++) {
      var r = between(3, 12);
      bubbles += '<circle class="bath__bubble" cx="' + between(20, 1180).toFixed(0) + '" cy="' + between(200, 290).toFixed(0) +
        '" r="' + r.toFixed(1) + '" fill="#bfeeff" fill-opacity=".14" stroke="#e8fbff" stroke-opacity=".55" stroke-width="1" style="animation-delay:-' +
        between(0, 7).toFixed(1) + 's"/>';
    }
    return `
<div class="scenery scenery--bath" data-backdrop="bath" aria-hidden="true">
  <svg class="scenery__svg" viewBox="0 0 1200 340" preserveAspectRatio="xMidYMax slice">
    <defs>
      <pattern id="bath-tile" width="46" height="46" patternUnits="userSpaceOnUse">
        <rect width="46" height="46" fill="#2a5a73"/>
        <rect x="2" y="2" width="42" height="42" rx="3" fill="#356f8a"/>
        <path d="M6 8l12-2" stroke="#fff" stroke-opacity=".18" stroke-width="2" stroke-linecap="round"/>
      </pattern>
      <linearGradient id="bath-shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#06121c" stop-opacity=".7"/><stop offset=".5" stop-color="#06121c" stop-opacity=".1"/><stop offset="1" stop-color="#06121c" stop-opacity=".3"/></linearGradient>
      <linearGradient id="bath-chrome" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f8fc"/><stop offset="1" stop-color="#8396ab"/></linearGradient>
      <radialGradient id="bath-glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#7ae7ff" stop-opacity=".28"/><stop offset="1" stop-color="#7ae7ff" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="1200" height="340" fill="url(#bath-tile)"/>
    <rect width="1200" height="340" fill="url(#bath-shade)"/>
    <ellipse cx="860" cy="250" rx="360" ry="110" fill="url(#bath-glow)"/>
    <g>
      <rect x="150" y="26" width="58" height="22" rx="8" fill="url(#bath-chrome)"/>
      <rect x="170" y="44" width="18" height="46" rx="6" fill="url(#bath-chrome)"/>
      <path d="M150 34h-24q-14 0-14 14v6" stroke="url(#bath-chrome)" stroke-width="16" fill="none" stroke-linecap="round"/>
      <circle class="bath__drip" cx="179" cy="102" r="3.4" fill="#bfeeff"/>
    </g>
    <g opacity=".95">
      <rect x="560" y="96" width="190" height="8" rx="3" fill="#d6e4ee"/>
      <rect x="578" y="58" width="22" height="38" rx="6" fill="#ff8fab"/><rect x="584" y="48" width="10" height="12" rx="3" fill="#fff"/>
      <rect x="612" y="68" width="24" height="28" rx="6" fill="#ffd166"/><rect x="618" y="60" width="12" height="10" rx="3" fill="#fff"/>
      <rect x="650" y="52" width="20" height="44" rx="6" fill="#7cf5a5"/><rect x="655" y="42" width="10" height="12" rx="3" fill="#fff"/>
    </g>
    <g transform="translate(1010 232)">
      <ellipse cx="0" cy="40" rx="42" ry="8" fill="#06121c" opacity=".35"/>
      <ellipse cx="0" cy="18" rx="34" ry="24" fill="#ffd54a"/><circle cx="20" cy="-10" r="18" fill="#ffd54a"/>
      <path d="M32 -8l18 4-18 6z" fill="#ff8a3c"/><circle cx="24" cy="-14" r="2.6" fill="#1b1a14"/>
      <path d="M-8 22q18 10 34-4" stroke="#e8b52a" stroke-width="3" fill="none" stroke-linecap="round"/>
    </g>
    ${bubbles}
    <rect x="0" y="296" width="1200" height="44" fill="#cfe0ea"/>
    <path d="M0 296h1200" stroke="#fff" stroke-opacity=".7" stroke-width="2"/>
    <rect x="0" y="296" width="1200" height="44" fill="#06121c" opacity=".35"/>
  </svg>
</div>`;
  }

  function studio() {
    return `
<div class="scenery scenery--studio" data-backdrop="studio" aria-hidden="true">
  <svg class="scenery__svg" viewBox="0 0 1200 340" preserveAspectRatio="xMidYMax slice">
    <defs>
      <linearGradient id="stu-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a0f1e"/><stop offset="1" stop-color="#141a30"/></linearGradient>
      <radialGradient id="stu-spot" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffb347" stop-opacity=".18"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="1200" height="340" fill="url(#stu-bg)"/>
    <ellipse cx="600" cy="300" rx="560" ry="150" fill="url(#stu-spot)"/>
    <g stroke="#fff" stroke-opacity=".05"><path d="M0 120h1200M0 200h1200M300 0v300M600 0v300M900 0v300"/></g>
    <rect x="0" y="298" width="1200" height="42" fill="#0b1020"/>
  </svg>
</div>`;
  }

  FUSE.registerBackdrop('meadow', meadow);
  FUSE.registerBackdrop('living', living);
  FUSE.registerBackdrop('bath', bath);
  FUSE.registerBackdrop('studio', studio);

  FUSE.backdropDefs.meadow = { label: 'Meadow', hue: '#f3a46a', accent: '#7cf5a5' };
  FUSE.backdropDefs.living = { label: 'Living room', hue: '#ff9a6c', accent: '#8d3a52' };
  FUSE.backdropDefs.bath = { label: 'Bathroom', hue: '#4cc9f0', accent: '#bfeeff' };
  FUSE.backdropDefs.studio = { label: 'Studio', hue: '#8f7bff', accent: '#ffb347' };

  /* ---------- the little backdrops inside each timeline chapter ---------- */

  var WINDOWS = {
    home: function () {
      return '<rect width="300" height="200" fill="#2a2150"/><circle cx="240" cy="40" r="16" fill="#fff3c4"/>' +
        '<path d="M60 200v-70l60-46 60 46v70z" fill="#d9885a"/><path d="M50 134l70-56 70 56" fill="none" stroke="#7a3f33" stroke-width="12" stroke-linejoin="round"/>' +
        '<rect x="104" y="150" width="32" height="50" fill="#4a2c26"/><rect x="72" y="140" width="22" height="22" fill="#ffd166"/><rect x="146" y="140" width="22" height="22" fill="#ffd166"/>' +
        '<rect x="150" y="70" width="14" height="30" fill="#7a3f33"/>';
    },
    hospital: function () {
      return '<rect width="300" height="200" fill="#1f3d63"/><rect y="150" width="300" height="50" fill="#16304f"/>' +
        '<rect x="70" y="50" width="160" height="150" fill="#e8f1f8"/><rect x="70" y="50" width="160" height="14" fill="#c4d6e6"/>' +
        '<rect x="132" y="72" width="36" height="36" rx="4" fill="#e0445a"/><path d="M150 78v24M138 90h24" stroke="#fff" stroke-width="8" stroke-linecap="round"/>' +
        '<g fill="#7ab4d8"><rect x="84" y="120" width="22" height="22"/><rect x="194" y="120" width="22" height="22"/><rect x="84" y="152" width="22" height="22"/><rect x="194" y="152" width="22" height="22"/></g>' +
        '<rect x="132" y="150" width="36" height="50" fill="#9fc3dc"/>';
    },
    school: function () {
      return '<rect width="300" height="200" fill="#2a5aa8"/><circle cx="48" cy="36" r="14" fill="#fff3c4"/>' +
        '<rect x="40" y="86" width="220" height="114" fill="#c2543a"/><path d="M30 90l120-52 120 52z" fill="#8f3a2a"/>' +
        '<rect x="130" y="130" width="40" height="70" fill="#3a2418"/><g fill="#ffe08a"><rect x="58" y="108" width="28" height="26"/><rect x="214" y="108" width="28" height="26"/><rect x="58" y="150" width="28" height="26"/><rect x="214" y="150" width="28" height="26"/></g>' +
        '<path d="M150 38V8" stroke="#ddd" stroke-width="3"/><path d="M150 8h26l-6 8 6 8h-26z" fill="#ffd166"/>' +
        '<circle cx="14" cy="170" r="22" fill="#3b8a50"/><rect x="12" y="170" width="4" height="30" fill="#5a3a22"/>';
    },
    campus: function () {
      return '<rect width="300" height="200" fill="#4a2c6b"/><circle cx="244" cy="40" r="12" fill="#ffd9a0"/>' +
        '<rect x="60" y="100" width="180" height="100" fill="#e6d9c2"/><path d="M60 100l90-44 90 44z" fill="#cdbd9f"/>' +
        '<g fill="#cdbd9f"><rect x="76" y="108" width="16" height="92"/><rect x="108" y="108" width="16" height="92"/><rect x="176" y="108" width="16" height="92"/><rect x="208" y="108" width="16" height="92"/></g>' +
        '<rect x="136" y="140" width="28" height="60" fill="#5a3a22"/><circle cx="150" cy="82" r="8" fill="#a8483a"/>' +
        '<path d="M0 190q60-18 120 0t180 0v10H0z" fill="#3b8a50"/>';
    },
    office: function () {
      var w = '';
      for (var r = 0; r < 6; r++) for (var c = 0; c < 6; c++) {
        w += '<rect x="' + (76 + c * 28) + '" y="' + (46 + r * 24) + '" width="14" height="12" fill="' + ((r * 7 + c * 3) % 4 ? '#ffd9a0' : '#27406b') + '"/>';
      }
      return '<rect width="300" height="200" fill="#1b2a52"/><rect x="20" y="96" width="46" height="104" fill="#16224a"/><rect x="236" y="76" width="44" height="124" fill="#16224a"/>' +
        '<rect x="66" y="30" width="170" height="170" fill="#2c3e6b"/>' + w + '<rect x="134" y="168" width="34" height="32" fill="#10182f"/>';
    },
    park: function () {
      return '<rect width="300" height="200" fill="#3d6ab5"/><circle cx="250" cy="40" r="18" fill="#fff3c4"/>' +
        '<path d="M0 150q80-50 160-10t140-20v80H0z" fill="#3b8a50"/><path d="M0 176q100-24 200-4t100-6v34H0z" fill="#2e7040"/>' +
        '<rect x="62" y="104" width="8" height="52" fill="#6b4425"/><circle cx="66" cy="94" r="28" fill="#2f8a4a"/><circle cx="46" cy="108" r="18" fill="#3aa05a"/>';
    },
    beach: function () {
      return '<rect width="300" height="200" fill="#ff9a6c"/><rect y="104" width="300" height="50" fill="#2a8fbd"/><circle cx="220" cy="82" r="22" fill="#fff0c4"/>' +
        '<path d="M0 154q60-14 120 0t180 0v46H0z" fill="#f2d29b"/><path d="M0 120q40-8 80 0t80 0 80 0 60 0" stroke="#fff" stroke-opacity=".55" stroke-width="3" fill="none"/>' +
        '<path d="M60 160v-52" stroke="#6b4425" stroke-width="5"/><path d="M60 108q-30-6-44 10M60 108q26-12 46 2M60 108q-6-22-30-26" stroke="#2f8a4a" stroke-width="7" fill="none" stroke-linecap="round"/>';
    },
    garage: function () {
      return '<rect width="300" height="200" fill="#1b1830"/><rect x="40" y="60" width="220" height="140" fill="#2a2748"/>' +
        '<g stroke="#3a3660" stroke-width="3"><path d="M40 90h220M40 120h220M40 150h220M40 180h220"/></g>' +
        '<path d="M150 20v28" stroke="#888" stroke-width="3"/><path d="M130 48h40l-8 16h-24z" fill="#ffd166"/><path d="M122 64l-22 120h100l-22-120z" fill="#ffd166" opacity=".14"/>' +
        '<rect x="196" y="150" width="50" height="50" fill="#6b4425"/><rect x="204" y="160" width="34" height="8" fill="#3a2418"/>';
    },
    city: function () {
      var out = '<rect width="300" height="200" fill="#3a2a6b"/><circle cx="60" cy="40" r="13" fill="#ffe9c4"/>';
      var xs = [10, 54, 98, 142, 186, 230];
      var hs = [90, 130, 70, 150, 100, 120];
      for (var i = 0; i < xs.length; i++) {
        out += '<rect x="' + xs[i] + '" y="' + (200 - hs[i]) + '" width="40" height="' + hs[i] + '" fill="#1b1744"/>';
        for (var y = 200 - hs[i] + 10; y < 190; y += 16) out += '<rect x="' + (xs[i] + 8) + '" y="' + y + '" width="6" height="8" fill="#ffd9a0" opacity=".8"/><rect x="' + (xs[i] + 24) + '" y="' + y + '" width="6" height="8" fill="#ffd9a0" opacity=".5"/>';
      }
      return out;
    },
    stage: function () {
      return '<rect width="300" height="200" fill="#16102e"/><path d="M60 0l-40 200h60zM240 0l40 200h-60zM150 0l-50 200h100z" fill="#ffd166" opacity=".14"/>' +
        '<rect y="156" width="300" height="44" fill="#2a1d48"/><path d="M0 156h300" stroke="#ffd166" stroke-opacity=".5" stroke-width="2"/>' +
        '<g fill="#ffd166"><path d="M40 40l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/><path d="M250 70l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/></g>';
    },
    night: function () {
      return '<rect width="300" height="200" fill="#0e1330"/><circle cx="220" cy="50" r="22" fill="#e8eeff"/><circle cx="210" cy="44" r="22" fill="#0e1330"/>' +
        '<g fill="#fff"><circle cx="40" cy="30" r="1.6"/><circle cx="100" cy="60" r="1.4"/><circle cx="160" cy="24" r="1.8"/><circle cx="64" cy="100" r="1.2"/><circle cx="270" cy="110" r="1.5"/></g>' +
        '<path d="M0 160q80-30 160-4t140-14v58H0z" fill="#1a2250"/>';
    }
  };
  var WINDOW_LABELS = {
    home: 'Home', hospital: 'Hospital', school: 'School', campus: 'College', office: 'Office', park: 'Park',
    beach: 'Beach', garage: 'Garage', city: 'City', stage: 'Stage', night: 'Night sky'
  };
  var windowCache = {};
  FUSE.windowKeys = Object.keys(WINDOWS);
  FUSE.windowLabels = WINDOW_LABELS;
  FUSE.windowBg = function (name) {
    var fn = WINDOWS[name] || WINDOWS.home;
    if (!windowCache[name]) {
      var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 200" preserveAspectRatio="xMidYMax slice">' + fn() + '</svg>';
      windowCache[name] = 'url(data:image/svg+xml,' + encodeURIComponent(svg).replace(/'/g, '%27').replace(/\(/g, '%28').replace(/\)/g, '%29') + ')';
    }
    return windowCache[name];
  };

  /* ---------- timeline presets ------------------------------------------ */

  var PRESETS = {
    life: {
      name: 'A life · him', blurb: 'Newborn to the first real desk.', hero: '👶',
      chapters: [
        { label: 'Day 1', title: 'Born', text: 'Tiny hands, loud lungs, big news.', bg: 'hospital', glyph: '🍼', hero: '👶' },
        { label: 'Age 6', title: 'First day at school', text: 'A backpack bigger than me.', bg: 'school', glyph: '🎒', hero: '🧒' },
        { label: 'Age 20', title: 'College', text: 'Cheap noodles, big ideas.', bg: 'campus', glyph: '🎓', hero: '🧑‍🎓' },
        { label: 'Age 30', title: 'Making it', text: 'The first desk with my name on it.', bg: 'office', glyph: '💼', hero: '👨‍💼' }
      ]
    },
    her: {
      name: 'A life · her', blurb: 'Same road, her story.', hero: '👶',
      chapters: [
        { label: 'Day 1', title: 'Born', text: 'The day everything changed.', bg: 'hospital', glyph: '🍼', hero: '👶' },
        { label: 'Age 6', title: 'School bell', text: 'Pigtails and a lunchbox.', bg: 'school', glyph: '🎒', hero: '👧' },
        { label: 'Age 21', title: 'Graduation', text: 'Cap in the air.', bg: 'campus', glyph: '🎓', hero: '👩‍🎓' },
        { label: 'Age 30', title: 'Leading the team', text: 'Her name on the door.', bg: 'office', glyph: '💼', hero: '👩‍💼' }
      ]
    },
    dog: {
      name: 'A dog’s life', blurb: 'Puppy to sofa king.', hero: '🐶',
      chapters: [
        { label: 'Week 8', title: 'Gotcha', text: 'One box, one very small tail.', bg: 'home', glyph: '📦', hero: '🐶' },
        { label: 'Year 1', title: 'Park legend', text: 'Fetch. Fetch. Fetch.', bg: 'park', glyph: '🎾', hero: '🐕' },
        { label: 'Year 5', title: 'Beach days', text: 'Sand in every fold.', bg: 'beach', glyph: '🏖️', hero: '🐕' },
        { label: 'Year 12', title: 'Sofa king', text: 'Still the best boy.', bg: 'night', glyph: '🛋️', hero: '🐕‍🦺' }
      ]
    },
    brand: {
      name: 'Our brand story', blurb: 'Idea, build, launch, today.', hero: '💡',
      chapters: [
        { label: '2019', title: 'The idea', text: 'Sketched on a napkin.', bg: 'night', glyph: '📝', hero: '💡' },
        { label: '2020', title: 'The garage', text: 'First prototype, first fire alarm.', bg: 'garage', glyph: '🛠️', hero: '🛠️' },
        { label: '2022', title: 'Launch day', text: 'Orders from 14 countries.', bg: 'city', glyph: '🚀', hero: '🚀' },
        { label: 'Today', title: 'Thank you', text: 'Because of you.', bg: 'stage', glyph: '🏆', hero: '🏆' }
      ]
    },
    kid: {
      name: 'Baby’s first year', blurb: 'Four milestones for the family.', hero: '👶',
      chapters: [
        { label: 'Month 1', title: 'Welcome home', text: 'Sleep is a rumour.', bg: 'home', glyph: '🧸', hero: '👶' },
        { label: 'Month 5', title: 'First giggle', text: 'Worth every night.', bg: 'park', glyph: '🎈', hero: '👶' },
        { label: 'Month 9', title: 'Crawling', text: 'Nothing is safe now.', bg: 'home', glyph: '🚼', hero: '🧒' },
        { label: 'Month 12', title: 'Cake time', text: 'One whole year.', bg: 'stage', glyph: '🎂', hero: '🧒' }
      ]
    }
  };
  FUSE.chapterPresets = PRESETS;

  /* ---------- actions: kick / open / pull -------------------------------- */

  var TAU = Math.PI * 2;
  function glow(stage, target, color, strength, r) {
    var ctx = stage.ctx;
    var g = ctx.createRadialGradient(target.x, target.y, 0, target.x, target.y, r);
    g.addColorStop(0, color.replace('A', (0.35 * strength + 0.04).toFixed(3)));
    g.addColorStop(1, color.replace('A', '0'));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(target.x, target.y, r, 0, TAU);
    ctx.fill();
  }

  FUSE.actionDefs = {
    kick: {
      mid: 'kick', after: 'scared', label: 'Kick it',
      draw: function (stage, hand, target, now) {
        var burn = stage.burn || 0;
        glow(stage, target, 'rgba(255,196,120,A)', burn, 70 + burn * 40);
        if (burn > 0.5 && Math.random() < 0.3) {
          stage.spawn({
            kind: 'dust', x: target.x + (Math.random() - 0.5) * 50, y: target.y + 18,
            vx: (Math.random() - 0.5) * 1.2, vy: -0.3 - Math.random() * 0.8,
            life: 500 + Math.random() * 400, size: 3 + Math.random() * 4, color: '185,140,95', grav: 0.004
          });
        }
      },
      celebrate: function (stage, target) {
        if (!target) return;
        for (var i = 0; i < 38; i++) {
          var ang = -Math.PI / 2 + (Math.random() - 0.5) * 2.4;
          var sp = 1.6 + Math.random() * 4.2;
          stage.spawn({
            kind: 'confetti', x: target.x + (Math.random() - 0.5) * 30, y: target.y - 6,
            vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, life: 700 + Math.random() * 800,
            size: 3 + Math.random() * 4, color: ['#b9824f', '#8a5a34', '#d9a671'][i % 3],
            grav: 0.16, spin: (Math.random() - 0.5) * 0.4
          });
        }
        for (var j = 0; j < 16; j++) {
          stage.spawn({
            kind: 'dust', x: target.x + (Math.random() - 0.5) * 70, y: target.y + 10,
            vx: (Math.random() - 0.5) * 2.4, vy: -0.3 - Math.random() * 0.9,
            life: 900 + Math.random() * 700, size: 8 + Math.random() * 12, color: '185,150,110', grav: -0.002
          });
        }
      }
    },
    open: {
      mid: 'open', after: 'cheer', label: 'Open it',
      draw: function (stage, hand, target, now) {
        var burn = stage.burn || 0;
        glow(stage, target, 'rgba(255,224,138,A)', burn, 60 + burn * 70);
        if (Math.random() < 0.18 + burn * 0.3) {
          stage.spawn({
            kind: 'spark', x: target.x + (Math.random() - 0.5) * 60, y: target.y - 10 - Math.random() * 30,
            vx: (Math.random() - 0.5) * 0.7, vy: -0.4 - Math.random() * 0.9,
            life: 500 + Math.random() * 500, size: 1 + Math.random() * 1.6, color: '#ffe08a', grav: -0.003
          });
        }
      },
      celebrate: function (stage, target) {
        if (!target) return;
        var cols = ['#ff5d8f', '#ffd166', '#7ae7ff', '#c77dff', '#7cf5a5'];
        for (var i = 0; i < 46; i++) {
          var ang = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
          var sp = 2 + Math.random() * 5;
          stage.spawn({
            kind: 'confetti', x: target.x + (Math.random() - 0.5) * 20, y: target.y - 10,
            vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, life: 900 + Math.random() * 900,
            size: 3 + Math.random() * 3.5, color: cols[i % 5], grav: 0.12, spin: (Math.random() - 0.5) * 0.4
          });
        }
      }
    },
    pull: {
      mid: 'pull', after: 'scared', label: 'Pull the plug',
      draw: function (stage, hand, target, now) {
        var burn = stage.burn || 0;
        var ctx = stage.ctx;
        var tight = 0.25 + burn * 0.75;
        var sag = (1 - tight) * 44;
        var mx = (hand.x + target.x) / 2;
        var my = Math.max(hand.y, target.y) + sag;
        ctx.save();
        ctx.lineCap = 'round';
        ctx.setLineDash([5, 4]);
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = 'rgba(214,226,238,.92)';
        ctx.beginPath();
        ctx.moveTo(hand.x, hand.y);
        ctx.quadraticCurveTo(mx, my, target.x, target.y - 4);
        ctx.stroke();
        ctx.restore();
        glow(stage, target, 'rgba(122,231,255,A)', burn, 52 + burn * 36);
        if (burn > 0.4 && Math.random() < 0.25) {
          stage.spawn({
            kind: 'spark', x: target.x + (Math.random() - 0.5) * 40, y: target.y,
            vx: (Math.random() - 0.5) * 0.8, vy: -0.4 - Math.random() * 0.8,
            life: 400 + Math.random() * 300, size: 1.2, color: '#bfeeff', grav: 0.01
          });
        }
      },
      celebrate: function (stage, target) {
        if (!target) return;
        for (var i = 0; i < 40; i++) {
          var ang = -Math.PI / 2 + (Math.random() - 0.5) * 2.6;
          var sp = 1.5 + Math.random() * 4.5;
          stage.spawn({
            kind: 'spark', x: target.x + (Math.random() - 0.5) * 30, y: target.y,
            vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, life: 500 + Math.random() * 700,
            size: 1.4 + Math.random() * 2, color: Math.random() < 0.5 ? '#7ae7ff' : '#dffaff', grav: 0.1
          });
        }
      }
    }
  };
  FUSE.actionTypes = FUSE.actionTypes || ['fuse', 'candles', 'charge'];
  FUSE.finaleTypes = FUSE.finaleTypes || ['fireworks', 'confetti', 'bubbles', 'stars'];
  FUSE.actionTypes.push('kick', 'open', 'pull');
  FUSE.finaleTypes.push('ants', 'card', 'drain');

  FUSE.labels = {
    actions: { fuse: 'Burn a fuse', candles: 'Light candles', charge: 'Charge up', kick: 'Kick it', open: 'Open it', pull: 'Pull the plug' },
    finales: {
      fireworks: '🎆 Fireworks', confetti: '🎉 Confetti', bubbles: '🫧 Bubbles', stars: '✨ Stars',
      ants: '🐜 Ant parade', card: '🎁 Gift card', drain: '🌀 Drain the page'
    }
  };

  /* ---------- props -------------------------------------------------------- */

  var P = FUSE.propDefs;
  P.anthill = {
    label: 'Ant hill', base: 'anthill', scale: 0.94, widthRatio: 1.46, anchor: { x: 0.5, y: 0.3 },
    action: 'kick', launch: false,
    copy: { run: 'Tiptoe to the anthill', action: 'Winding up a kick', warn: 'Here they come!', launch: 'Parade time' }
  };
  P.present = {
    label: 'Present', base: 'present', scale: 0.86, widthRatio: 1.12, anchor: { x: 0.5, y: 0.34 },
    action: 'open', launch: false, intro: 'wake',
    copy: { run: 'Rise and shine', action: 'Unwrapping…', warn: 'What is inside?', launch: 'Surprise!' }
  };
  P.drain = {
    label: 'Bath plug', base: 'drain', scale: 0.62, widthRatio: 2.36, anchor: { x: 0.5, y: 0.56 },
    action: 'pull', launch: false,
    copy: { run: 'Tiptoe to the plug', action: 'Pulling the plug', warn: 'Hold on…', launch: 'Glug glug' }
  };
  P.chapters = {
    label: 'Timeline', base: 'spark', scale: 1, widthRatio: 0.73, anchor: { x: 0.5, y: 0.45 },
    action: 'charge', launch: false,
    copy: { run: 'Once upon a time', action: 'Growing up', warn: 'Almost there', launch: 'And so on…' }
  };

  /* ---------- scenes (they show up in the gallery and the builder) ------- */

  var S = FUSE.scenes;
  var T = { lightStart: 0.52, fuseBurn: 0.74, finaleAt: 0.965 };

  S.push({
    id: 'ants', name: 'Ant Parade',
    blurb: 'Kick the anthill. Out march the ants, each carrying a product picture.',
    backdrop: 'meadow', prop: 'anthill', propX: 0.7, hero: { kind: 'kid' }, action: 'kick',
    finale: { type: 'ants', palette: 'amber', word: 'Fresh drops', note: 'Carried in by our hardest workers' },
    timing: T
  });
  S.push({
    id: 'gift', name: 'Morning Gift',
    blurb: 'Wake up, run to the fireplace, open the present. It is a card full of pictures.',
    backdrop: 'living', prop: 'present', propX: 0.7, hero: { kind: 'kid' }, action: 'open',
    finale: { type: 'card', palette: 'candy', word: 'Just for you', note: 'Open for this season’s picks' },
    timing: { lightStart: 0.56, fuseBurn: 0.77, finaleAt: 0.965 }
  });
  S.push({
    id: 'drain', name: 'Plug Pull',
    blurb: 'Tiptoe over, pull the plug. The whole page swirls down the drain.',
    backdrop: 'bath', prop: 'drain', propX: 0.7, hero: { kind: 'kid' }, action: 'pull',
    finale: { type: 'drain', palette: 'ice', word: 'All gone.', note: 'Everything just went down the drain. Want it back?' },
    timing: T
  });
  S.push({
    id: 'timeline', name: 'Timeline: A Life',
    blurb: 'Four chapters along the strip, each with its own picture, text and backdrop.',
    backdrop: 'studio', prop: 'chapters', propX: 0.7, hero: { kind: 'emoji', emoji: '👶' }, action: 'charge',
    chapters: PRESETS.life.chapters,
    finale: { type: 'confetti', palette: 'candy', word: 'And counting', note: '' },
    timing: T
  });
  S.push({
    id: 'dogs', name: 'Timeline: A Dog’s Life',
    blurb: 'From one small box to the sofa throne, in four stops.',
    backdrop: 'studio', prop: 'chapters', propX: 0.7, hero: { kind: 'emoji', emoji: '🐶' }, action: 'charge',
    chapters: PRESETS.dog.chapters,
    finale: { type: 'confetti', palette: 'amber', word: 'Good dog', note: '' },
    timing: T
  });
  S.push({
    id: 'brand', name: 'Timeline: Our Story',
    blurb: 'Tell your brand story in four chapters, with your own images.',
    backdrop: 'studio', prop: 'chapters', propX: 0.7, hero: { kind: 'emoji', emoji: '💡' }, action: 'charge',
    chapters: PRESETS.brand.chapters,
    finale: { type: 'fireworks', palette: 'amber', word: 'Thank you', note: '' },
    timing: T
  });
})(window);
