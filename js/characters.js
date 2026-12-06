// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-bf82431d
/* =========================================================================
   characters.js — inline SVG rigs
   Every character lives in its own 140x200 (or 80x160) box so it can be
   dropped into the stage at any height. Limb groups carry transform origins
   so CSS keyframes can swing them.
   ========================================================================= */
(function (global) {
  'use strict';

  var KID = `
<svg class="kid" viewBox="0 0 140 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="fz-shirt" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ff9a63"/><stop offset="1" stop-color="#ff5f3d"/>
    </linearGradient>
    <linearGradient id="fz-pants" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#3a4d75"/><stop offset="1" stop-color="#243352"/>
    </linearGradient>
    <linearGradient id="fz-skin" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffd6a8"/><stop offset="1" stop-color="#f3b482"/>
    </linearGradient>
    <linearGradient id="fz-shoe" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffd166"/><stop offset="1" stop-color="#f0a83c"/>
    </linearGradient>
    <radialGradient id="fz-cheek" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="#ff8e72" stop-opacity=".65"/>
      <stop offset="1" stop-color="#ff8e72" stop-opacity="0"/>
    </radialGradient>
  </defs>

  <ellipse class="kid__shadow" cx="70" cy="192" rx="34" ry="7" fill="#04070e" opacity=".45"/>

  <g class="kid__root">
    <!-- back arm -->
    <g class="kid__arm kid__arm--back">
      <rect x="33" y="82" width="18" height="17" rx="8.5" fill="#ef5b39"/>
      <rect x="34" y="91" width="14" height="41" rx="7" fill="url(#fz-skin)"/>
      <circle cx="41" cy="133" r="7.6" fill="url(#fz-skin)"/>
    </g>

    <!-- back leg -->
    <g class="kid__leg kid__leg--back">
      <rect x="54" y="124" width="16" height="46" rx="8" fill="url(#fz-skin)"/>
      <rect x="54" y="158" width="16" height="14" rx="4" fill="#f4efe6"/>
      <rect x="46" y="172" width="32" height="14" rx="7" fill="url(#fz-shoe)"/>
      <path d="M48 184h28" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".65"/>
    </g>

    <!-- torso -->
    <path class="kid__torso" d="M50 86 Q70 78 90 86 L94 118 Q70 126 46 118 Z" fill="url(#fz-shirt)"/>
    <path d="M52 96 Q70 104 88 96 L86 104 Q70 111 54 104 Z" fill="#fff" opacity=".16"/>
    <circle cx="70" cy="104" r="6" fill="#ffe28a" opacity=".95"/>
    <path d="M70 100.5l1.3 2.6 2.9.4-2.1 2 .5 2.9-2.6-1.4-2.6 1.4.5-2.9-2.1-2 2.9-.4z" fill="#c9522f"/>

    <!-- shorts -->
    <rect x="48" y="114" width="44" height="24" rx="10" fill="url(#fz-pants)"/>
    <path d="M70 118v18" stroke="#1b2740" stroke-width="2" opacity=".55"/>

    <!-- front leg -->
    <g class="kid__leg kid__leg--front">
      <rect x="73" y="124" width="16" height="46" rx="8" fill="url(#fz-skin)"/>
      <rect x="73" y="158" width="16" height="14" rx="4" fill="#f4efe6"/>
      <rect x="64" y="172" width="32" height="14" rx="7" fill="url(#fz-shoe)"/>
      <path d="M66 184h28" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".65"/>
    </g>

    <!-- neck + head -->
    <rect x="63" y="70" width="14" height="14" rx="7" fill="#eaa878"/>
    <g class="kid__head">
      <circle cx="43" cy="56" r="5.5" fill="#f6b183"/>
      <circle cx="97" cy="56" r="5.5" fill="#f6b183"/>
      <circle cx="70" cy="51" r="27" fill="url(#fz-skin)"/>
      <path class="kid__hair" d="M43 52C41 28 55 16 70 16s29 12 27 36c-4-11-12-16-27-16s-23 5-27 16z" fill="#2b2f45"/>
      <path class="kid__tuft" d="M66 17c1-9 12-12 17-6-6 1-11 4-13 9z" fill="#2b2f45"/>
      <g class="kid__eyes">
        <ellipse cx="60" cy="54" rx="4.6" ry="5.4" fill="#1a1f2e"/>
        <ellipse cx="80" cy="54" rx="4.6" ry="5.4" fill="#1a1f2e"/>
        <circle cx="61.6" cy="52" r="1.5" fill="#fff"/>
        <circle cx="81.6" cy="52" r="1.5" fill="#fff"/>
      </g>
      <ellipse class="kid__blush" cx="53" cy="64" rx="6" ry="4" fill="url(#fz-cheek)"/>
      <ellipse class="kid__blush" cx="87" cy="64" rx="6" ry="4" fill="url(#fz-cheek)"/>
      <path class="kid__smile" d="M63 65q7 7 14 0" stroke="#b9694a" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      <ellipse class="kid__mouth-o" cx="70" cy="68" rx="5" ry="6" fill="#8d4a34" opacity="0"/>
    </g>

    <!-- front arm (holds the match) -->
    <g class="kid__arm kid__arm--front">
      <rect x="89" y="82" width="18" height="17" rx="8.5" fill="#ff6b46"/>
      <rect x="92" y="91" width="14" height="41" rx="7" fill="url(#fz-skin)"/>
      <circle cx="99" cy="133" r="7.6" fill="url(#fz-skin)"/>
      <g class="kid__match">
        <rect x="97.5" y="127" width="3.6" height="17" rx="1.8" fill="#c98b4b" transform="rotate(-38 99 131)"/>
        <circle class="kid__matchGlow" cx="107" cy="120" r="11" fill="#ff7a4d" opacity=".35"/>
        <circle class="kid__matchFlame" cx="107" cy="120" r="4.6" fill="#ffd166"/>
        <circle cx="107" cy="120" r="2" fill="#fff8dc"/>
      </g>
    </g>
  </g>
</svg>`;

  var BOTTLE = `
<svg class="bottle" viewBox="0 0 140 220" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="fz-glass" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#8fdcf5" stop-opacity=".38"/>
      <stop offset=".22" stop-color="#e8fbff" stop-opacity=".72"/>
      <stop offset=".5" stop-color="#6fc9e8" stop-opacity=".26"/>
      <stop offset=".78" stop-color="#cdf5ff" stop-opacity=".55"/>
      <stop offset="1" stop-color="#7fd2ec" stop-opacity=".34"/>
    </linearGradient>
    <linearGradient id="fz-liquid" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffd166" stop-opacity=".55"/>
      <stop offset="1" stop-color="#ff7a4d" stop-opacity=".32"/>
    </linearGradient>
    <clipPath id="fz-bottle-clip">
      <path d="M46 208 L38 208 Q28 208 28 197 L28 120 Q28 98 50 90 L56 52 Q56 42 66 42 L74 42 Q84 42 84 52 L90 90 Q112 98 112 120 L112 197 Q112 208 102 208 L94 208 Z"/>
    </clipPath>
  </defs>
  <ellipse cx="70" cy="211" rx="44" ry="7" fill="#04070e" opacity=".4"/>
  <path d="M46 208 L38 208 Q28 208 28 197 L28 120 Q28 98 50 90 L56 52 Q56 42 66 42 L74 42 Q84 42 84 52 L90 90 Q112 98 112 120 L112 197 Q112 208 102 208 L94 208 Z"
        fill="url(#fz-glass)" stroke="#c9f4ff" stroke-opacity=".55" stroke-width="2"/>
  <g clip-path="url(#fz-bottle-clip)">
    <rect x="24" y="156" width="94" height="60" fill="url(#fz-liquid)"/>
    <rect x="38" y="132" width="64" height="42" rx="7" fill="#f4efe6" opacity=".88"/>
    <text x="70" y="151" text-anchor="middle" font-family="Space Grotesk, sans-serif" font-size="11" font-weight="700" letter-spacing="2.4" fill="#1b2438">FIZZ</text>
    <path d="M60 158h20M66 164h14" stroke="#ff6b35" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>
  </g>
  <path d="M40 112q5 4 5 16v62" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".35"/>
  <path d="M100 116q-4 4-4 14v58" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".18"/>
  <rect x="56" y="36" width="28" height="9" rx="4.5" fill="#ffd166"/>
  <rect x="58" y="38" width="24" height="4" rx="2" fill="#fff2c4" opacity=".8"/>
</svg>`;

  var ROCKET = `
<svg class="rocket" viewBox="0 0 80 160" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="fz-body" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#fffaf0"/><stop offset=".6" stop-color="#f4efe6"/><stop offset="1" stop-color="#d9d0c0"/>
    </linearGradient>
    <linearGradient id="fz-nose" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ffb07a"/><stop offset="1" stop-color="#ff5f3d"/>
    </linearGradient>
  </defs>
  <path d="M24 110 L5 152 L26 143 Z" fill="#ff6b35"/>
  <path d="M56 110 L75 152 L54 143 Z" fill="#e8542c"/>
  <path d="M40 4 C57 30 61 52 61 72 L19 72 C19 52 23 30 40 4 Z" fill="url(#fz-nose)"/>
  <path d="M40 4 C49 22 54 46 55 72 L40 72 Z" fill="#fff" opacity=".22"/>
  <rect x="22" y="60" width="36" height="84" rx="12" fill="url(#fz-body)"/>
  <path d="M22 96h36" stroke="#ff6b35" stroke-width="5" opacity=".9"/>
  <path d="M22 130h36" stroke="#ffb347" stroke-width="4" opacity=".55"/>
  <circle cx="40" cy="86" r="11.5" fill="#12203c" stroke="#ffd166" stroke-width="3"/>
  <circle cx="40" cy="86" r="5" fill="#7ae7ff" opacity=".85"/>
  <circle cx="37" cy="83" r="1.8" fill="#fff"/>
  <rect x="24" y="138" width="32" height="10" rx="5" fill="#b9ae9d"/>
  <path d="M30 152h20" stroke="#8d8172" stroke-width="4" stroke-linecap="round"/>
</svg>`;

  var FLAME = `
<svg class="flame" viewBox="0 0 60 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <path d="M30 4C52 34 44 72 30 98 16 72 8 34 30 4Z" fill="#ff6b35"/>
  <path d="M30 20C45 42 38 68 30 88 22 68 15 42 30 20Z" fill="#ffb347"/>
  <path d="M30 40C38 54 34 70 30 80 26 70 22 54 30 40Z" fill="#fff8dc"/>
</svg>`;

  var CAKE = `
<svg class="cake" viewBox="0 0 200 170" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="fz-cake-a" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffd7e5"/><stop offset="1" stop-color="#ff9fc4"/>
    </linearGradient>
    <linearGradient id="fz-cake-b" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff3e0"/><stop offset="1" stop-color="#ffd9b3"/>
    </linearGradient>
    <linearGradient id="fz-cake-plate" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#e8f2ff"/><stop offset="1" stop-color="#9fb2cc"/>
    </linearGradient>
    <linearGradient id="fz-candle" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#ffe9f2"/><stop offset="1" stop-color="#ffc2da"/>
    </linearGradient>
  </defs>
  <ellipse cx="100" cy="158" rx="82" ry="8" fill="#04070e" opacity=".45"/>
  <ellipse cx="100" cy="153" rx="86" ry="11" fill="url(#fz-cake-plate)"/>
  <ellipse cx="100" cy="150" rx="72" ry="7" fill="#c7d6e8"/>

  <!-- bottom tier -->
  <path d="M20 150v-44q0-8 8-8h144q8 0 8 8v44z" fill="url(#fz-cake-a)"/>
  <path d="M20 111q14 12 26 0t26 0 26 0 26 0 26 0 22 0v13q-12 12-25 0t-26 0-26 0-26 0-26 0-23 0z" fill="#fff6fa"/>
  <g fill="#ffd166">
    <circle cx="44" cy="130" r="3"/><circle cx="76" cy="138" r="2.6"/><circle cx="108" cy="127" r="3"/>
    <circle cx="142" cy="137" r="2.6"/><circle cx="166" cy="128" r="2.2"/>
  </g>
  <g fill="#7ae7ff">
    <rect x="58" y="124" width="7" height="3" rx="1.5" transform="rotate(-18 61 125)"/>
    <rect x="96" y="133" width="7" height="3" rx="1.5" transform="rotate(12 99 134)"/>
    <rect x="128" y="122" width="7" height="3" rx="1.5" transform="rotate(-8 131 123)"/>
  </g>

  <!-- top tier -->
  <path d="M48 106v-30q0-8 8-8h88q8 0 8 8v30z" fill="url(#fz-cake-b)"/>
  <path d="M48 77q11 11 22 0t22 0 22 0 22 0 16 0v11q-10 11-22 0t-22 0-22 0-22 0-16 0z" fill="#fff6fa"/>
  <g fill="#ff8fab">
    <circle cx="70" cy="92" r="2.6"/><circle cx="100" cy="97" r="2.4"/><circle cx="130" cy="90" r="2.6"/>
  </g>

  <!-- candles -->
  <g>
    <rect x="51" y="34" width="8" height="30" rx="3" fill="url(#fz-candle)"/>
    <rect x="74" y="26" width="8" height="38" rx="3" fill="url(#fz-candle)"/>
    <rect x="96" y="30" width="8" height="34" rx="3" fill="url(#fz-candle)"/>
    <rect x="118" y="26" width="8" height="38" rx="3" fill="url(#fz-candle)"/>
    <rect x="141" y="34" width="8" height="30" rx="3" fill="url(#fz-candle)"/>
    <g stroke="#6b4a3a" stroke-width="2" stroke-linecap="round">
      <path d="M55 34v-5"/><path d="M78 26v-5"/><path d="M100 30v-5"/><path d="M122 26v-5"/><path d="M145 34v-5"/>
    </g>
  </g>
</svg>`;

  var PORTAL = `
<svg class="portal" viewBox="0 0 140 230" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <radialGradient id="fz-portal-core" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="#f4fdff"/>
      <stop offset=".35" stop-color="#8ff0ff"/>
      <stop offset=".72" stop-color="#4b8bff" stop-opacity=".75"/>
      <stop offset="1" stop-color="#6b4cff" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="fz-portal-stone" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#4a5a86"/><stop offset=".5" stop-color="#2b3555"/><stop offset="1" stop-color="#151d33"/>
    </linearGradient>
    <linearGradient id="fz-portal-run" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#7ae7ff" stop-opacity=".2"/>
      <stop offset=".5" stop-color="#e8fbff"/>
      <stop offset="1" stop-color="#8f7bff" stop-opacity=".2"/>
    </linearGradient>
  </defs>
  <ellipse cx="70" cy="219" rx="58" ry="9" fill="#04070e" opacity=".5"/>
  <path d="M70 18c30 0 52 26 52 62v112H18V80c0-36 22-62 52-62z" fill="url(#fz-portal-stone)"/>
  <path d="M70 30c24 0 41 21 41 51v99H29V81c0-30 17-51 41-51z" fill="#080d19"/>
  <ellipse class="portal__core" cx="70" cy="112" rx="41" ry="68" fill="url(#fz-portal-core)"/>
  <g class="portal__runes" stroke="url(#fz-portal-run)" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".9">
    <path d="M32 62l8 10-8 10"/><path d="M108 62l-8 10 8 10"/>
    <path d="M26 150l7 9-7 9"/><path d="M114 150l-7 9 7 9"/>
    <circle cx="70" cy="44" r="6"/><path d="M70 38v12M64 44h12"/>
  </g>
  <path d="M22 204h96v14H22z" fill="#1a2440"/>
  <path d="M30 196h80v10H30z" fill="#2b3555"/>
  <g fill="#4a5a86">
    <path d="M8 216l16-22 14 22z"/><path d="M102 216l16-24 14 24z"/>
  </g>
  <g fill="#7ae7ff" opacity=".75">
    <circle cx="46" cy="180" r="2"/><circle cx="94" cy="168" r="1.6"/><circle cx="70" cy="196" r="2.4"/>
  </g>
</svg>`;

  var CHEST = `
<svg class="chest" viewBox="0 0 180 130" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="fz-chest-wood" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#9a5b34"/><stop offset=".55" stop-color="#74401f"/><stop offset="1" stop-color="#4a2712"/>
    </linearGradient>
    <linearGradient id="fz-chest-lid" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#b06b3c"/><stop offset="1" stop-color="#6d3a1c"/>
    </linearGradient>
    <linearGradient id="fz-chest-gold" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffe9a8"/><stop offset=".5" stop-color="#ffc247"/><stop offset="1" stop-color="#c98a1d"/>
    </linearGradient>
    <radialGradient id="fz-chest-glow" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="#fff3c4" stop-opacity=".95"/>
      <stop offset=".45" stop-color="#ffc247" stop-opacity=".55"/>
      <stop offset="1" stop-color="#ffc247" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <ellipse cx="90" cy="122" rx="74" ry="8" fill="#04070e" opacity=".5"/>
  <ellipse class="chest__glow" cx="90" cy="62" rx="76" ry="46" fill="url(#fz-chest-glow)" opacity=".55"/>

  <!-- body -->
  <path d="M22 64h136v48q0 6-6 6H28q-6 0-6-6z" fill="url(#fz-chest-wood)"/>
  <path d="M22 78h136v6H22z" fill="#4a2712" opacity=".7"/>
  <path d="M22 98h136v5H22z" fill="#4a2712" opacity=".55"/>
  <g fill="none" stroke="#3a1d0c" stroke-opacity=".45" stroke-width="2">
    <path d="M45 66v50M90 66v50M135 66v50"/>
  </g>

  <!-- lid -->
  <path class="chest__lid" d="M22 64V50q0-24 24-24h88q24 0 24 24v14z" fill="url(#fz-chest-lid)"/>
  <path d="M46 64V50q0-16 16-16h56q16 0 16 16v14z" fill="#050a14" opacity=".35"/>
  <path d="M40 56q14-20 50-20t50 20" fill="none" stroke="#c98a1d" stroke-opacity=".35" stroke-width="3"/>

  <!-- straps -->
  <g fill="url(#fz-chest-gold)">
    <rect x="30" y="28" width="11" height="88" rx="3"/>
    <rect x="139" y="28" width="11" height="88" rx="3"/>
    <rect x="20" y="62" width="142" height="9" rx="4"/>
    <rect x="20" y="104" width="142" height="8" rx="4"/>
  </g>
  <g fill="#7a4d0f" opacity=".5">
    <circle cx="35.5" cy="38" r="2.4"/><circle cx="35.5" cy="54" r="2.4"/><circle cx="35.5" cy="76" r="2.4"/>
    <circle cx="144.5" cy="38" r="2.4"/><circle cx="144.5" cy="54" r="2.4"/><circle cx="144.5" cy="76" r="2.4"/>
  </g>

  <!-- lock -->
  <g>
    <rect x="77" y="56" width="26" height="30" rx="6" fill="url(#fz-chest-gold)" stroke="#8a5a10" stroke-width="1.5"/>
    <path d="M84 56v-7a6 6 0 0 1 12 0v7" fill="none" stroke="#8a5a10" stroke-width="3"/>
    <circle cx="90" cy="69" r="4" fill="#4a2708"/>
    <path d="M90 72v7" stroke="#4a2708" stroke-width="2.6" stroke-linecap="round"/>
  </g>
</svg>`;

  var CAR = `
<svg class="car" viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="fz-car-body" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffd166"/><stop offset=".55" stop-color="#ff9a4d"/><stop offset="1" stop-color="#e8622a"/>
    </linearGradient>
    <linearGradient id="fz-car-glass" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#bfeaff"/><stop offset=".6" stop-color="#5b9bd5"/><stop offset="1" stop-color="#23365c"/>
    </linearGradient>
    <radialGradient id="fz-car-light" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="#fff8d8"/><stop offset=".5" stop-color="#ffe9a8" stop-opacity=".8"/>
      <stop offset="1" stop-color="#ffd166" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="fz-car-tyre" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#2b3141"/><stop offset="1" stop-color="#0b0f18"/>
    </linearGradient>
  </defs>
  <ellipse cx="100" cy="101" rx="76" ry="7" fill="#04070e" opacity=".5"/>

  <!-- body -->
  <path d="M18 78q0-10 8-13l20-7 16-20q4-5 10-5h54q9 0 14 7l17 20 25 7q8 3 8 11v8q0 5-5 5H23q-5 0-5-5z" fill="url(#fz-car-body)"/>
  <path d="M52 58l13-17q2-3 5-3h22v20z" fill="url(#fz-car-glass)"/>
  <path d="M98 38h17q4 0 6 3l13 17H98z" fill="url(#fz-car-glass)"/>
  <path d="M98 39h-8" stroke="#ffd166" stroke-width="2" opacity=".7"/>
  <path d="M36 71q28-7 62-7t60 7" fill="none" stroke="#ffe9b0" stroke-opacity=".35" stroke-width="2"/>
  <rect x="28" y="76" width="144" height="6" rx="3" fill="#a83f16" opacity=".45"/>

  <!-- lights -->
  <circle cx="183" cy="70" r="16" fill="url(#fz-car-light)" class="car__beam"/>
  <ellipse cx="181" cy="70" rx="4.5" ry="6" fill="#fff8d8"/>
  <ellipse cx="23" cy="73" rx="4" ry="5.5" fill="#ff6b5c"/>
  <rect x="14" y="76" width="10" height="6" rx="2" fill="#7a3010"/>

  <!-- wheels -->
  <g class="car__wheel car__wheel--back">
    <circle cx="56" cy="87" r="19" fill="url(#fz-car-tyre)"/>
    <circle cx="56" cy="87" r="9" fill="#cfd6e6"/>
    <circle cx="56" cy="87" r="3.4" fill="#8a94a8"/>
    <g stroke="#8a94a8" stroke-width="2">
      <path d="M56 80v14M49 87h14M51 82l10 10M61 82l-10 10"/>
    </g>
  </g>
  <g class="car__wheel car__wheel--front">
    <circle cx="148" cy="87" r="19" fill="url(#fz-car-tyre)"/>
    <circle cx="148" cy="87" r="9" fill="#cfd6e6"/>
    <circle cx="148" cy="87" r="3.4" fill="#8a94a8"/>
    <g stroke="#8a94a8" stroke-width="2">
      <path d="M148 80v14M141 87h14M143 82l10 10M153 82l-10 10"/>
    </g>
  </g>
</svg>`;

  var SPARK = `
<svg class="spark-orb" viewBox="0 0 80 110" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <radialGradient id="fz-spark-core" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="#ffffff"/>
      <stop offset=".32" stop-color="#c9f7ff"/>
      <stop offset=".68" stop-color="#7ae7ff"/>
      <stop offset="1" stop-color="#6b4cff" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="fz-spark-ring" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#c9f7ff" stop-opacity=".1"/>
      <stop offset=".5" stop-color="#e8fbff" stop-opacity=".85"/>
      <stop offset="1" stop-color="#8f7bff" stop-opacity=".05"/>
    </linearGradient>
  </defs>
  <ellipse cx="40" cy="104" rx="22" ry="5" fill="#04070e" opacity=".4"/>
  <ellipse class="spark-orb__ring" cx="40" cy="60" rx="34" ry="10" fill="none" stroke="url(#fz-spark-ring)" stroke-width="1.6" transform="rotate(-16 40 60)"/>
  <ellipse class="spark-orb__ring spark-orb__ring--b" cx="40" cy="60" rx="30" ry="9" fill="none" stroke="url(#fz-spark-ring)" stroke-width="1.2" transform="rotate(24 40 60)"/>
  <circle class="spark-orb__glow" cx="40" cy="60" r="30" fill="url(#fz-spark-core)" opacity=".35"/>
  <circle class="spark-orb__core" cx="40" cy="60" r="13" fill="url(#fz-spark-core)"/>
  <circle cx="40" cy="60" r="5.2" fill="#ffffff"/>
  <g class="spark-orb__bits" fill="#e8fbff">
    <circle cx="18" cy="36" r="1.7"/><circle cx="64" cy="32" r="1.3"/>
    <circle cx="66" cy="82" r="1.8"/><circle cx="14" cy="78" r="1.2"/>
    <path d="M40 18l1.6 5.4L47 25l-5.4 1.6L40 32l-1.6-5.4L33 25l5.4-1.6z"/>
  </g>
</svg>`;

  global.FUSE = global.FUSE || {};
  global.FUSE.characters = {
    kid: KID,
    car: CAR,
    bottle: BOTTLE,
    rocket: ROCKET,
    flame: FLAME,
    cake: CAKE,
    portal: PORTAL,
    chest: CHEST,
    spark: SPARK
  };
  global.FUSE.art = global.FUSE.characters;
})(window);
