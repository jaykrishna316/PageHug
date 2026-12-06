// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-3bb1c38a
/* =========================================================================
   backdrops.js — generated scenery for the pinned stage
   Each backdrop is one SVG scene, drawn at 1200x340 and sliced to fit.
   The floor line sits around y=298 so actors standing on the CSS ground
   strip line up with it.
   ========================================================================= */
(function (global) {
  'use strict';

  var seed = 1;
  function rnd() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  function between(a, b) { return a + rnd() * (b - a); }
  function starField(n, maxY, maxR) {
    var out = '';
    for (var i = 0; i < n; i++) {
      var r = between(0.6, maxR || 1.8);
      out += '<circle cx="' + between(0, 1200).toFixed(0) + '" cy="' + between(0, maxY || 240).toFixed(0) +
        '" r="' + r.toFixed(1) + '" fill="#dceaff" opacity="' + between(0.18, 0.85).toFixed(2) +
        '" class="scenery__star"/>';
    }
    return out;
  }

  /* ------------------------------------------------------------------ */
  /* backyard                                                            */
  /* ------------------------------------------------------------------ */
  function yard() {
    seed = 7;
    var stars = starField(46, 230, 1.9);
    var fireflies = '';
    for (var i = 0; i < 14; i++) {
      fireflies += '<circle class="scenery__fly" cx="' + between(80, 1120).toFixed(0) +
        '" cy="' + between(210, 300).toFixed(0) + '" r="' + between(1.2, 2.4).toFixed(1) +
        '" fill="#ffe9a8" style="animation-delay:-' + between(0, 6).toFixed(1) + 's"/>';
    }
    var bushes = '';
    for (var b = 0; b < 9; b++) {
      var bx = b * 150 + between(-20, 20);
      bushes += '<ellipse cx="' + bx.toFixed(0) + '" cy="305" rx="' + between(50, 90).toFixed(0) +
        '" ry="' + between(22, 40).toFixed(0) + '" fill="#060d1a"/>';
    }
    return `
<div class="scenery scenery--yard" data-backdrop="yard" aria-hidden="true">
  <svg class="scenery__svg" viewBox="0 0 1200 340" preserveAspectRatio="xMidYMax slice">
    <defs>
      <linearGradient id="yard-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#070a12" stop-opacity="0"/>
        <stop offset=".38" stop-color="#0a1122" stop-opacity=".82"/>
        <stop offset="1" stop-color="#12203c"/>
      </linearGradient>
      <radialGradient id="yard-moon" cx=".38" cy=".34" r=".7">
        <stop offset="0" stop-color="#fffaf0"/><stop offset=".62" stop-color="#ffe6b8"/>
        <stop offset="1" stop-color="#e2b57e"/>
      </radialGradient>
      <radialGradient id="yard-haze" cx=".5" cy=".5" r=".5">
        <stop offset="0" stop-color="#ff9a4d" stop-opacity=".16"/>
        <stop offset="1" stop-color="#ff9a4d" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="yard-hill-a" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#111f3a"/><stop offset="1" stop-color="#0b1528"/>
      </linearGradient>
      <linearGradient id="yard-hill-b" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#0b1324"/><stop offset="1" stop-color="#070d19"/>
      </linearGradient>
      <pattern id="yard-fence" width="34" height="64" patternUnits="userSpaceOnUse">
        <rect x="2" y="10" width="9" height="54" rx="3" fill="#0a101d"/>
        <path d="M6.5 4l5.5 8H1z" fill="#0a101d"/>
      </pattern>
    </defs>

    <rect width="1200" height="340" fill="url(#yard-sky)"/>
    <circle cx="980" cy="74" r="132" fill="url(#yard-haze)"/>
    <circle cx="980" cy="74" r="31" fill="url(#yard-moon)"/>
    <circle cx="968" cy="66" r="5" fill="#d8ae7c" opacity=".35"/>
    <circle cx="992" cy="88" r="3.4" fill="#d8ae7c" opacity=".3"/>
    ${stars}

    <path class="scenery__layer scenery__layer--far" d="M0 340V262q160-92 330-32t280-26 270 6 320-52v182z" fill="url(#yard-hill-a)"/>
    <path class="scenery__layer scenery__layer--near" d="M0 340v-46q170-58 350-12t300-22 250 18 300-34v96z" fill="url(#yard-hill-b)"/>

    <g opacity=".85">
      <rect x="0" y="272" width="1200" height="52" fill="url(#yard-fence)"/>
      <rect x="0" y="281" width="1200" height="5" fill="#0a101d"/>
      <rect x="0" y="303" width="1200" height="5" fill="#0a101d" opacity=".8"/>
    </g>
    ${bushes}
    ${fireflies}
    <rect x="0" y="300" width="1200" height="40" fill="#060b15"/>
  </svg>
</div>`;
  }

  /* ------------------------------------------------------------------ */
  /* party room                                                          */
  /* ------------------------------------------------------------------ */
  function party() {
    seed = 23;
    var flags = '';
    var colors = ['#ff5d8f', '#ffd166', '#7ae7ff', '#c77dff', '#7cf5a5'];
    for (var row = 0; row < 2; row++) {
      var y = 26 + row * 34;
      var sag = row ? 12 : 18;
      for (var i = 0; i < 18; i++) {
        var x = i * 70 + (row ? 20 : 0);
        var yy = y + Math.sin((i / 17) * Math.PI) * sag;
        flags += '<path d="M' + x + ' ' + yy.toFixed(1) + ' l30 0 l-15 30 z" fill="' +
          colors[(i + row) % colors.length] + '" opacity="' + (row ? 0.5 : 0.78) + '"/>';
      }
      flags += '<path d="M0 ' + y + ' Q600 ' + (y + sag * 2) + ' 1240 ' + y +
        '" fill="none" stroke="#f6e9d2" stroke-opacity=".22" stroke-width="1.5"/>';
    }

    var balloons = '';
    var bx = [130, 250, 940, 1060, 820];
    for (var b = 0; b < bx.length; b++) {
      var by = 120 + (b % 3) * 34;
      var col = colors[b % colors.length];
      balloons +=
        '<g class="scenery__balloon" style="animation-delay:-' + between(0, 5).toFixed(1) + 's">' +
        '<path d="M' + bx[b] + ' ' + (by + 40) + ' q10 46 -4 84" stroke="#ffffff" stroke-opacity=".22" fill="none"/>' +
        '<ellipse cx="' + bx[b] + '" cy="' + by + '" rx="26" ry="32" fill="' + col + '" opacity=".82"/>' +
        '<ellipse cx="' + (bx[b] - 8) + '" cy="' + (by - 10) + '" rx="8" ry="11" fill="#fff" opacity=".32"/>' +
        '<path d="M' + (bx[b] - 5) + ' ' + (by + 31) + 'l10 0l-5 8z" fill="' + col + '"/>' +
        '</g>';
    }

    return `
<div class="scenery scenery--party" data-backdrop="party" aria-hidden="true">
  <svg class="scenery__svg" viewBox="0 0 1200 340" preserveAspectRatio="xMidYMax slice">
    <defs>
      <linearGradient id="party-wall" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#070a12" stop-opacity="0"/>
        <stop offset=".3" stop-color="#221433" stop-opacity=".88"/>
        <stop offset=".78" stop-color="#2b1738"/>
        <stop offset="1" stop-color="#1a1026"/>
      </linearGradient>
      <radialGradient id="party-spot" cx=".5" cy=".2" r=".6">
        <stop offset="0" stop-color="#ffb8d2" stop-opacity=".34"/>
        <stop offset="1" stop-color="#ffb8d2" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="party-floor" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#2a1836"/><stop offset="1" stop-color="#120a1c"/>
      </linearGradient>
    </defs>
    <rect width="1200" height="340" fill="url(#party-wall)"/>
    <circle cx="380" cy="60" r="320" fill="url(#party-spot)"/>
    <circle cx="890" cy="90" r="260" fill="url(#party-spot)" opacity=".7"/>
    ${flags}

    <g opacity=".9">
      <rect x="72" y="70" width="150" height="170" rx="10" fill="#0d1730" stroke="#3c2a54" stroke-width="6"/>
      <rect x="84" y="82" width="126" height="146" fill="#101d3c"/>
      <circle cx="180" cy="112" r="19" fill="#ffe6b8" opacity=".85"/>
      <circle cx="120" cy="160" r="1.7" fill="#dceaff"/><circle cx="150" cy="132" r="1.3" fill="#dceaff"/>
      <circle cx="190" cy="196" r="1.5" fill="#dceaff"/><circle cx="104" cy="132" r="1.2" fill="#dceaff"/>
      <path d="M84 228v-26l36-22 34 18 32-28 24 14v44z" fill="#0b152c"/>
      <path d="M147 82v146M84 155h126" stroke="#3c2a54" stroke-width="5"/>
    </g>

    ${balloons}

    <rect x="0" y="292" width="1200" height="48" fill="url(#party-floor)"/>
    <path d="M0 292h1200" stroke="#ffb8d2" stroke-opacity=".18" stroke-width="1.5"/>
    <g opacity=".5">
      <ellipse cx="240" cy="300" rx="90" ry="10" fill="#ff8fab" opacity=".12"/>
      <ellipse cx="760" cy="302" rx="120" ry="12" fill="#c77dff" opacity=".12"/>
      <ellipse cx="1080" cy="298" rx="70" ry="8" fill="#7ae7ff" opacity=".1"/>
    </g>
  </svg>
</div>`;
  }

  /* ------------------------------------------------------------------ */
  /* city dusk                                                           */
  /* ------------------------------------------------------------------ */
  function city() {
    seed = 41;
    function skyline(yBase, hMin, hMax, width, fill, windowFill, winChance) {
      var out = '';
      for (var x = -20; x < 1220; x += width) {
        var h = between(hMin, hMax);
        var w = width - between(2, 10);
        out += '<rect x="' + x.toFixed(0) + '" y="' + (yBase - h).toFixed(0) + '" width="' + w.toFixed(0) +
          '" height="' + h.toFixed(0) + '" fill="' + fill + '"/>';
        for (var wy = yBase - h + 12; wy < yBase - 10; wy += 14) {
          for (var wx = x + 8; wx < x + w - 8; wx += 12) {
            if (rnd() < (winChance || 0.3)) {
              out += '<rect x="' + wx.toFixed(0) + '" y="' + wy.toFixed(0) + '" width="5" height="6" fill="' +
                windowFill + '" opacity="' + between(0.3, 0.95).toFixed(2) + '"/>';
            }
          }
        }
      }
      return out;
    }
    var far = skyline(292, 70, 150, 62, '#131b34', '#ffd9a0', 0.18);
    var mid = skyline(300, 60, 170, 78, '#0d1428', '#ffd9a0', 0.22);
    var near = skyline(306, 40, 105, 96, '#080d1c', '#9fd8ff', 0.14);

    var lamps = '';
    for (var i = 0; i < 7; i++) {
      var lx = 70 + i * 175;
      lamps += '<g opacity=".85"><rect x="' + lx + '" y="246" width="3" height="56" fill="#060a14"/>' +
        '<path d="M' + lx + ' 246h26" stroke="#060a14" stroke-width="3"/>' +
        '<circle cx="' + (lx + 26) + '" cy="248" r="4.5" fill="#ffe6ad"/>' +
        '<circle cx="' + (lx + 26) + '" cy="248" r="16" fill="#ffd68a" opacity=".16"/></g>';
    }

    return `
<div class="scenery scenery--city" data-backdrop="city" aria-hidden="true">
  <svg class="scenery__svg" viewBox="0 0 1200 340" preserveAspectRatio="xMidYMax slice">
    <defs>
      <linearGradient id="city-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#070a12" stop-opacity="0"/>
        <stop offset=".26" stop-color="#171333" stop-opacity=".85"/>
        <stop offset=".6" stop-color="#38234a"/>
        <stop offset=".84" stop-color="#6b3a4c"/>
        <stop offset="1" stop-color="#2a1b2c"/>
      </linearGradient>
      <radialGradient id="city-sun" cx=".5" cy=".5" r=".5">
        <stop offset="0" stop-color="#ffb98a" stop-opacity=".65"/>
        <stop offset=".45" stop-color="#ff7a4d" stop-opacity=".22"/>
        <stop offset="1" stop-color="#ff7a4d" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="1200" height="340" fill="url(#city-sky)"/>
    <circle cx="640" cy="272" r="240" fill="url(#city-sun)"/>
    <circle cx="640" cy="262" r="24" fill="#ffd9a0" opacity=".5"/>
    ${starField(34, 150, 1.6)}
    ${far}
    <g class="scenery__layer scenery__layer--near">${mid}</g>
    ${lamps}
    ${near}
    <rect x="0" y="300" width="1200" height="40" fill="#080c17"/>
    <path d="M0 306h1200" stroke="#ffd166" stroke-opacity=".12" stroke-width="2"/>
    <path d="M0 322h1200" stroke="#ffd166" stroke-opacity=".22" stroke-width="2" stroke-dasharray="34 30"/>
  </svg>
</div>`;
  }

  /* ------------------------------------------------------------------ */
  /* deep sea                                                            */
  /* ------------------------------------------------------------------ */
  function sea() {
    seed = 59;
    var rays = '';
    for (var i = 0; i < 6; i++) {
      rays += '<path d="M' + (140 + i * 190) + ' -20 l74 0 l-140 330 l-54 0z" fill="#8ff5ff" opacity="' +
        between(0.03, 0.08).toFixed(3) + '"/>';
    }
    var weeds = '';
    for (var w = 0; w < 12; w++) {
      var wx = between(30, 1170);
      var wh = between(34, 96);
      weeds += '<path class="scenery__weed" d="M' + wx.toFixed(0) + ' 302 q' + between(-10, 10).toFixed(0) +
        ' -' + (wh * 0.5).toFixed(0) + ' 0 -' + wh.toFixed(0) + '" stroke="#1d7f7a" stroke-width="' +
        between(3, 7).toFixed(0) + '" fill="none" stroke-linecap="round" opacity="' +
        between(0.35, 0.7).toFixed(2) + '"/>';
    }
    var fish = '';
    for (var f = 0; f < 9; f++) {
      var fx = between(40, 1150);
      var fy = between(90, 270);
      var fs = between(0.5, 1.1);
      var col = ['#ffd166', '#7cf5a5', '#ff8fab', '#7ae7ff'][f % 4];
      fish += '<g class="scenery__fish" style="animation-delay:-' + between(0, 8).toFixed(1) +
        's" transform="translate(' + fx.toFixed(0) + ' ' + fy.toFixed(0) + ') scale(' + fs.toFixed(2) + ')">' +
        '<ellipse cx="0" cy="0" rx="12" ry="7" fill="' + col + '" opacity=".55"/>' +
        '<path d="M-11 0l-8-6v12z" fill="' + col + '" opacity=".55"/>' +
        '<circle cx="6" cy="-2" r="1.6" fill="#04121c"/></g>';
    }
    var bubbles = '';
    for (var b = 0; b < 18; b++) {
      bubbles += '<circle class="scenery__bubble" cx="' + between(30, 1170).toFixed(0) + '" cy="' +
        between(90, 310).toFixed(0) + '" r="' + between(1.5, 5).toFixed(1) + '" fill="none" stroke="#c9f7ff" stroke-opacity="' +
        between(0.2, 0.5).toFixed(2) + '" style="animation-delay:-' + between(0, 9).toFixed(1) + 's"/>';
    }
    return `
<div class="scenery scenery--sea" data-backdrop="sea" aria-hidden="true">
  <svg class="scenery__svg" viewBox="0 0 1200 340" preserveAspectRatio="xMidYMax slice">
    <defs>
      <linearGradient id="sea-water" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#071019" stop-opacity="0"/>
        <stop offset=".24" stop-color="#072634" stop-opacity=".9"/>
        <stop offset=".64" stop-color="#063c4c"/>
        <stop offset="1" stop-color="#03222e"/>
      </linearGradient>
      <radialGradient id="sea-glow" cx=".5" cy=".5" r=".5">
        <stop offset="0" stop-color="#7ae7ff" stop-opacity=".2"/>
        <stop offset="1" stop-color="#7ae7ff" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="1200" height="340" fill="url(#sea-water)"/>
    ${rays}
    <circle cx="640" cy="250" r="280" fill="url(#sea-glow)"/>
    ${fish}
    <path d="M0 340v-34q120-40 250-14t260 6 280-22 410 14v50z" fill="#041822"/>
    <path d="M0 340v-18q180-24 330-6t300-14 300 8 270-8v38z" fill="#021018"/>
    <g opacity=".85">
      <ellipse cx="180" cy="304" rx="96" ry="34" fill="#03151f"/>
      <ellipse cx="1030" cy="308" rx="130" ry="42" fill="#03151f"/>
      <ellipse cx="600" cy="316" rx="80" ry="24" fill="#02121a"/>
    </g>
    ${weeds}
    ${bubbles}
    <rect x="0" y="300" width="1200" height="40" fill="#021018" opacity=".55"/>
  </svg>
</div>`;
  }

  /* ------------------------------------------------------------------ */
  /* deep space                                                          */
  /* ------------------------------------------------------------------ */
  function space() {
    seed = 83;
    var stars = '';
    for (var i = 0; i < 90; i++) {
      stars += '<circle cx="' + between(0, 1200).toFixed(0) + '" cy="' + between(0, 260).toFixed(0) +
        '" r="' + between(0.5, 2.1).toFixed(1) + '" fill="#e8f2ff" opacity="' +
        between(0.25, 0.95).toFixed(2) + '" class="scenery__star" style="animation-delay:-' +
        between(0, 6).toFixed(1) + 's"/>';
    }
    var crumbs = '';
    for (var c = 0; c < 8; c++) {
      crumbs += '<circle cx="' + between(0, 1200).toFixed(0) + '" cy="' + between(280, 320).toFixed(0) +
        '" r="' + between(3, 12).toFixed(0) + '" fill="#0d1226" opacity=".9"/>';
    }
    return `
<div class="scenery scenery--space" data-backdrop="space" aria-hidden="true">
  <svg class="scenery__svg" viewBox="0 0 1200 340" preserveAspectRatio="xMidYMax slice">
    <defs>
      <linearGradient id="space-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#070a12" stop-opacity="0"/>
        <stop offset=".4" stop-color="#0a0d1f" stop-opacity=".85"/>
        <stop offset="1" stop-color="#0b1024"/>
      </linearGradient>
      <radialGradient id="space-neb" cx=".5" cy=".5" r=".5">
        <stop offset="0" stop-color="#8f7bff" stop-opacity=".3"/>
        <stop offset=".55" stop-color="#ff5d8f" stop-opacity=".1"/>
        <stop offset="1" stop-color="#ff5d8f" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="space-planet" cx=".34" cy=".3" r=".8">
        <stop offset="0" stop-color="#ffd9a0"/><stop offset=".55" stop-color="#ff9a6c"/>
        <stop offset="1" stop-color="#7a3f5c"/>
      </radialGradient>
      <linearGradient id="space-ground" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#141a33"/><stop offset="1" stop-color="#080b16"/>
      </linearGradient>
    </defs>
    <rect width="1200" height="340" fill="url(#space-sky)"/>
    <ellipse cx="330" cy="120" rx="380" ry="230" fill="url(#space-neb)"/>
    <ellipse cx="960" cy="70" rx="300" ry="180" fill="url(#space-neb)" opacity=".6"/>
    ${stars}
    <g opacity=".92">
      <circle cx="1032" cy="118" r="52" fill="url(#space-planet)"/>
      <ellipse cx="1032" cy="118" rx="86" ry="17" fill="none" stroke="#ffd9a0" stroke-opacity=".5" stroke-width="3" transform="rotate(-18 1032 118)"/>
      <ellipse cx="1032" cy="118" rx="86" ry="17" fill="none" stroke="#7ae7ff" stroke-opacity=".22" stroke-width="1" transform="rotate(-18 1032 118)"/>
    </g>
    <circle cx="188" cy="76" r="26" fill="#101a33"/>
    <circle cx="180" cy="70" r="6" fill="#0a1122"/><circle cx="196" cy="86" r="4" fill="#0a1122"/>

    <path d="M0 340v-38q150-52 290-14t250-24 260 16 400-30v90z" fill="url(#space-ground)"/>
    <path d="M0 302q170-38 320-4t290 4 300-22 290 12" fill="none" stroke="#2a3560" stroke-opacity=".5" stroke-width="1.5"/>
    ${crumbs}
    <rect x="0" y="300" width="1200" height="40" fill="#080b16"/>
  </svg>
</div>`;
  }

  var BUILDERS = { yard: yard, party: party, city: city, sea: sea, space: space };

  function markup(name) {
    var fn = BUILDERS[name] || BUILDERS.yard;
    return fn();
  }

  global.FUSE = global.FUSE || {};
  global.FUSE.backdropMarkup = markup;
  /* other files add their own backdrops here (see scenes-extra.js) */
  global.FUSE.registerBackdrop = function (name, fn) { BUILDERS[name] = fn; };
})(window);
