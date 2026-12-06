// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-66e972ee
/* =========================================================================
   journey.js — "order journeys" that play in the bottom strip.
   A person taps an order on a phone, a bubble flies to the store in the
   middle, a driver collects the bag and rides it back to the person.
   Presets: food, store, parcel. Names / emoji are editable (config.journey).
   ========================================================================= */
(function (global) {
  'use strict';
  var FUSE = global.FUSE = global.FUSE || {};
  var U = FUSE.util;

  var PRESETS = {
    food:   { label: 'Food delivery', store: 'Your Kitchen', glyph: '🍔', item: '🍕', awn1: '#e8473b', awn2: '#fff1e6', vehicle: 'scooter', body: '#e8473b',
              copy: { run: 'Placing the order', action: 'The kitchen is on it', warn: 'On its way!', launch: 'Delivered, still hot' } },
    store:  { label: 'Corner store run', store: 'Your Store', glyph: '🏪', item: '🛒', awn1: '#2fa866', awn2: '#fff3d9', vehicle: 'scooter', body: '#ff8a3d',
              copy: { run: 'Ordering from the app', action: 'Packing your bag', warn: 'Out for delivery', launch: 'At your door' } },
    seven:  { label: 'Corner store (tri-colour)', store: '7-Eleven', glyph: '🥤', item: '🥤', awn1: '#F4811F', awn2: '#008163', vehicle: 'scooter', body: '#F4811F',
              bands: ['#F4811F', '#008163', '#EE2526'], bld: '#f8f5ee', signBg: '#ffffff', signFg: '#00664f',
              copy: { run: 'Ordering from the app', action: 'Packing your bag', warn: 'Out for delivery', launch: 'At your door' } },
    parcel: { label: 'Parcel delivery', store: 'Your Warehouse', glyph: '📦', item: '📦', awn1: '#3a78d6', awn2: '#e9f1ff', vehicle: 'van', body: '#3a78d6',
              copy: { run: 'Checking out', action: 'Packing the box', warn: 'The van is rolling', launch: 'Delivered!' } }
  };

  /* ---------- art ------------------------------------------------------- */

  function home() {
    return '<svg class="jr-home" viewBox="0 0 120 110" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<path d="M8 52L60 8l52 44z" fill="#b8553b"/><path d="M8 52L60 8l52 44" fill="none" stroke="rgba(255,255,255,.2)" stroke-width="2"/>' +
      '<rect x="18" y="52" width="84" height="54" fill="#f2dcc0"/><rect x="18" y="52" width="84" height="6" fill="rgba(0,0,0,.08)"/>' +
      '<rect x="74" y="66" width="20" height="40" rx="3" fill="#6b4524"/><circle cx="90" cy="87" r="1.8" fill="#ffd166"/>' +
      '<rect x="28" y="66" width="30" height="24" rx="3" fill="#8fd3ee"/><path d="M43 66v24M28 78h30" stroke="#f2dcc0" stroke-width="2"/>' +
      '<rect x="84" y="14" width="10" height="20" fill="#8f4630"/></svg>';
  }

  function person() {
    return '<svg class="jr-person" viewBox="0 0 70 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<path d="M28 84v28M42 84v28" stroke="#2b3a67" stroke-width="9" stroke-linecap="round"/>' +
      '<ellipse cx="27" cy="114" rx="7" ry="3.5" fill="#222"/><ellipse cx="43" cy="114" rx="7" ry="3.5" fill="#222"/>' +
      '<rect x="20" y="50" width="30" height="40" rx="12" fill="#ff8a3d"/>' +
      '<path d="M22 58q-10 14-6 28" stroke="#ff8a3d" stroke-width="9" stroke-linecap="round" fill="none"/>' +
      '<circle cx="16" cy="88" r="4.5" fill="#f5c9a0"/>' +
      '<path class="jr-arm" d="M48 58q14 4 14-12" stroke="#ff8a3d" stroke-width="9" stroke-linecap="round" fill="none"/>' +
      '<circle cx="35" cy="34" r="15" fill="#f5c9a0"/><path d="M20 32q2-18 18-17 12 1 14 14-10-8-32 3z" fill="#2b2f45"/>' +
      '<circle cx="30.5" cy="36" r="1.7" fill="#1d1410"/><circle cx="40" cy="36" r="1.7" fill="#1d1410"/><path d="M31 42q4 3 8 0" fill="none" stroke="#a5532c" stroke-width="1.5" stroke-linecap="round"/></svg>';
  }

  function phone() {
    return '<svg class="jr-phone" viewBox="0 0 36 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<rect x="1.5" y="1.5" width="33" height="61" rx="7" fill="#161a26" stroke="#8b93a8" stroke-width="2"/>' +
      '<rect x="5" y="7" width="26" height="50" rx="3" fill="#f6f1e7"/>' +
      '<rect x="5" y="7" width="26" height="9" rx="3" fill="var(--jr-accent,#ff6b35)"/>' +
      '<rect x="8" y="20" width="9" height="9" rx="2" fill="#e5dcc8"/><rect x="19" y="21" width="10" height="2.4" rx="1" fill="#cfc4aa"/><rect x="19" y="26" width="7" height="2.4" rx="1" fill="#cfc4aa"/>' +
      '<rect x="8" y="32" width="9" height="9" rx="2" fill="#e5dcc8"/><rect x="19" y="33" width="10" height="2.4" rx="1" fill="#cfc4aa"/><rect x="19" y="38" width="7" height="2.4" rx="1" fill="#cfc4aa"/>' +
      '<rect class="jr-btn" x="8" y="46" width="20" height="7" rx="3.5" fill="var(--jr-accent,#ff6b35)"/>' +
      '<path class="jr-tick" d="M12 49.5l3 3 6-6" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }

  function storeSvg(name, glyph, awn1, awn2, p) {
    p = p || {};
    var fs = name.length > 11 ? 8.5 : name.length > 8 ? 10 : 12;
    var stripes = '';
    if (p.bands) {
      p.bands.forEach(function (c, k) { stripes += '<rect x="6" y="' + (40 + k * 8) + '" width="108" height="8" fill="' + c + '"/>'; });
      stripes += '<rect x="6" y="64" width="108" height="3" fill="rgba(0,0,0,.12)"/>';
    } else for (var i = 0; i < 8; i++) stripes += '<path d="M' + (8 + i * 13) + ' 44h13l-2 14q-4.5 4-9 0z" fill="' + (i % 2 ? awn2 : awn1) + '"/>';
    return '<svg class="jr-store" viewBox="0 0 120 130" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<rect x="6" y="38" width="108" height="88" rx="4" fill="' + (p.bld || '#efe6d4') + '"/><rect x="6" y="38" width="108" height="8" fill="rgba(0,0,0,.08)"/>' +
      '<rect x="14" y="6" width="92" height="32" rx="6" fill="' + (p.signBg || '#1d2338') + '" stroke="rgba(0,0,0,.18)" stroke-width="1.5"/>' +
      '<text x="29" y="29" font-size="19" text-anchor="middle">' + U.esc(glyph) + '</text>' +
      '<text x="68" y="27" font-size="' + fs + '" font-weight="800" text-anchor="middle" fill="' + (p.signFg || '#ffd166') + '" font-family="Space Grotesk,Arial,sans-serif">' + U.esc(name) + '</text>' +
      stripes +
      '<rect x="16" y="68" width="48" height="40" rx="3" fill="#bfe3f2"/><path d="M40 68v40M16 88h48" stroke="#efe6d4" stroke-width="2"/>' +
      '<g class="jr-lit"><rect x="16" y="68" width="48" height="40" rx="3" fill="#ffe08a" opacity=".0"/></g>' +
      '<rect x="78" y="68" width="26" height="58" rx="3" fill="#6b4524"/><circle cx="98" cy="98" r="2" fill="#ffd166"/>' +
      '<circle class="jr-ring" cx="60" cy="118" r="0" fill="none"/></svg>';
  }

  function scooter(body) {
    return '<svg class="jr-scooter" viewBox="0 0 150 110" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<ellipse cx="76" cy="104" rx="52" ry="4" fill="#000" opacity=".28"/>' +
      '<g class="jr-wheel"><circle cx="36" cy="88" r="15" fill="#1d2030"/><circle cx="36" cy="88" r="7" fill="#9aa3b8"/><path d="M36 74v28M22 88h28" stroke="#4a5068" stroke-width="2"/></g>' +
      '<g class="jr-wheel"><circle cx="116" cy="88" r="15" fill="#1d2030"/><circle cx="116" cy="88" r="7" fill="#9aa3b8"/><path d="M116 74v28M102 88h28" stroke="#4a5068" stroke-width="2"/></g>' +
      '<path d="M44 82q18-22 44-14l18 18q-6 8-18 8H52z" fill="' + body + '"/>' +
      '<path d="M22 60h14l10 24" stroke="#2a2f45" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M18 58h12" stroke="#2a2f45" stroke-width="5" stroke-linecap="round"/>' +
      '<rect x="88" y="34" width="38" height="32" rx="6" fill="#ffd166" stroke="rgba(0,0,0,.2)" stroke-width="1.5"/><path d="M88 46h38" stroke="rgba(0,0,0,.18)" stroke-width="2"/>' +
      '<path d="M70 66l8-26" stroke="#2b3a67" stroke-width="10" stroke-linecap="round"/><path d="M78 40l-20 6" stroke="#2b3a67" stroke-width="9" stroke-linecap="round"/><path d="M58 46l-26 14" stroke="#ff8a3d" stroke-width="7" stroke-linecap="round"/>' +
      '<rect x="64" y="26" width="26" height="30" rx="10" fill="#ff8a3d" transform="rotate(-12 77 41)"/>' +
      '<circle cx="62" cy="18" r="13" fill="#f5c9a0"/><path d="M48 18q0-16 15-16 14 0 14 16z" fill="' + body + '"/><path d="M48 18h30" stroke="rgba(0,0,0,.25)" stroke-width="2"/>' +
      '<circle cx="56" cy="22" r="1.6" fill="#1d1410"/></svg>';
  }

  function van(body) {
    /* drawn facing LEFT (the way it drives): mirror the shapes, keep the emoji upright */
    return '<svg class="jr-scooter jr-van" viewBox="0 0 170 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<ellipse cx="86" cy="94" rx="64" ry="4" fill="#000" opacity=".28"/>' +
      '<g transform="translate(170 0) scale(-1 1)">' +
      '<path d="M16 76V34q0-8 8-8h78v50z" fill="' + body + '"/><path d="M102 38h30q10 0 18 16l10 8v14H102z" fill="' + body + '"/><path d="M110 44h22q6 0 12 12h-34z" fill="#bfe3f2"/>' +
      '<path d="M16 50h86" stroke="rgba(255,255,255,.3)" stroke-width="3"/>' +
      '<g class="jr-wheel"><circle cx="46" cy="78" r="13" fill="#1d2030"/><circle cx="46" cy="78" r="6" fill="#9aa3b8"/><path d="M46 66v24M34 78h24" stroke="#4a5068" stroke-width="2"/></g>' +
      '<g class="jr-wheel"><circle cx="130" cy="78" r="13" fill="#1d2030"/><circle cx="130" cy="78" r="6" fill="#9aa3b8"/><path d="M130 66v24M118 78h24" stroke="#4a5068" stroke-width="2"/></g>' +
      '</g><text x="112" y="46" font-size="16" text-anchor="middle">📦</text></svg>';
  }

  var BAG = '<svg class="jr-bagsvg" viewBox="0 0 40 46" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M8 16h24l3 28H5z" fill="#d8b277" stroke="#8b6532" stroke-width="1.5"/><path d="M13 16q0-11 7-11t7 11" fill="none" stroke="#8b6532" stroke-width="2.5"/><text x="20" y="36" font-size="13" text-anchor="middle">★</text></svg>';

  /* thumbnails for the scene cards */
  FUSE.art = FUSE.art || {};
  FUSE.art.jfood = storeSvg('Kitchen', '🍔', '#e8473b', '#fff1e6');
  FUSE.art.jstore = storeSvg('Store', '🏪', '#2fa866', '#fff3d9');
  FUSE.art.jparcel = storeSvg('Depot', '📦', '#3a78d6', '#e9f1ff');
  FUSE.art.jseven = storeSvg('7-Eleven', '🥤', '#F4811F', '#008163', PRESETS.seven);

  /* ---------- config ---------------------------------------------------- */

  function presetOf(c) { return PRESETS[(FUSE.propDefs[c.prop] || {}).journey] || PRESETS.food; }

  function cfgOf(c) {
    var p = presetOf(c), j = c.journey || {};
    return {
      store: (j.store || p.store).slice(0, 16),
      glyph: (j.glyph || p.glyph).slice(0, 4),
      item: (j.item || p.item).slice(0, 4),
      p: p
    };
  }

  function markup(c, mobile) {
    var k = cfgOf(c), p = k.p;
    var vehicle = p.vehicle === 'van' ? van(p.body) : scooter(p.body);
    return '<div class="jr" data-journey style="--jr-accent:' + p.body + '">' +
      '<div class="jr__road"><i class="jr__route" data-route></i></div>' +
      '<div class="jr__spot jr__spot--home" style="--x:' + (mobile ? 0.13 : 0.1) + '">' + home() + '</div>' +
      '<div class="jr__spot jr__spot--user" style="--x:' + (mobile ? 0.2 : 0.17) + '">' + person() + '<div class="jr__phone">' + phone() + '</div></div>' +
      '<div class="jr__spot jr__spot--store" data-store style="--x:' + (mobile ? 0.58 : 0.52) + '">' + storeSvg(k.store, k.glyph, p.awn1, p.awn2, p) +
        '<span class="jr__prep"><i></i></span><span class="jr__steam"></span></div>' +
      '<div class="jr__bubble" data-bubble><span>' + U.esc(k.item) + '</span></div>' +
      '<div class="jr__bag" data-bag>' + BAG + '</div>' +
      '<div class="jr__driver" data-driver>' + vehicle + '</div>' +
    '</div>';
  }

  /* ---------- per-frame --------------------------------------------------- */

  function seg(v, a, b) { return U.clamp((v - a) / (b - a), 0, 1); }

  function update(stage, p) {
    var root = stage.actorLayer.querySelector('[data-journey]');
    if (!root) return;
    var c = stage.config;
    var mobile = stage.isMobile;
    var j = U.clamp(p / Math.max(0.5, c.timing.finaleAt - 0.02), 0, 1);
    var userX = mobile ? 0.2 : 0.17, storeX = mobile ? 0.58 : 0.52;
    var doorX = storeX - 0.045, rideFrom = storeX + 0.02;

    var s2 = seg(j, 0.13, 0.4);
    var bx = U.lerp(userX + 0.03, storeX, U.easeInOut(s2));
    var by = 0.3 + Math.sin(Math.PI * s2) * 0.62;   /* 0..1 of the free height, so it never leaves the strip */
    var prep = seg(j, 0.4, 0.56);

    var s3 = seg(j, 0.56, 0.68);
    var drvX = U.lerp(1.12, rideFrom, U.easeOut(s3));
    var s5 = seg(j, 0.74, 0.95);
    if (j >= 0.74) drvX = U.lerp(rideFrom, userX + 0.1, U.easeInOut(s5));

    var pick = seg(j, 0.68, 0.74);
    var bagX, bagY;
    if (j < 0.68) { bagX = doorX; bagY = 0; }
    else if (j < 0.74) { bagX = U.lerp(doorX, rideFrom - 0.01, pick); bagY = Math.sin(Math.PI * pick) * 0.35; }
    else if (j < 0.95) { bagX = drvX - 0.012; bagY = 0.05; }
    else { bagX = U.lerp(drvX - 0.012, userX + 0.055, seg(j, 0.95, 1)); bagY = 0.05 * (1 - seg(j, 0.95, 1)); }

    root.style.setProperty('--bx', bx.toFixed(4));
    root.style.setProperty('--by', by.toFixed(3));
    root.style.setProperty('--dx', drvX.toFixed(4));
    root.style.setProperty('--gx', bagX.toFixed(4));
    root.style.setProperty('--gy', bagY.toFixed(3));
    root.style.setProperty('--prep', prep.toFixed(3));
    root.style.setProperty('--route', (j < 0.74 ? 0 : s5).toFixed(3));

    root.classList.toggle('is-tap', j > 0.035 && j < 0.16);
    root.classList.toggle('is-sent', j > 0.035);
    root.classList.toggle('is-flying', j > 0.13 && j < 0.4);
    root.classList.toggle('is-prep', j >= 0.4 && j < 0.68);
    root.classList.toggle('is-ready', j >= 0.56);
    root.classList.toggle('is-riding', (j > 0.56 && j < 0.69) || (j > 0.74 && j < 0.95));
    root.classList.toggle('is-bagged', j >= 0.74);
    root.classList.toggle('is-left', j >= 0.74);
    root.classList.toggle('is-home', j >= 0.95);
  }

  /* ---------- props + scenes ---------------------------------------------- */

  var P = FUSE.propDefs, S = FUSE.scenes;
  Object.keys(PRESETS).forEach(function (k) {
    P['journey-' + k] = {
      label: PRESETS[k].label, base: 'j' + k, scale: 1, widthRatio: 1, anchor: { x: 0.5, y: 0.5 },
      action: 'charge', launch: false, journey: k, copy: PRESETS[k].copy
    };
  });
  var T = { lightStart: 0.32, fuseBurn: 0.66, finaleAt: 0.965 };
  S.push({
    id: 'jr-food', name: 'Order In: Food', group: 'journeys',
    blurb: 'Tap order on a phone. A bubble flies to the kitchen, a rider grabs the bag and brings it back.',
    backdrop: 'city', prop: 'journey-food', propX: 0.7, hero: { kind: 'kid' }, action: 'charge',
    journey: { store: 'Your Kitchen', glyph: '🍔', item: '🍕' },
    finale: { type: 'card', palette: 'candy', word: 'Order up', note: 'Hot picks, delivered' }, timing: T
  });
  S.push({
    id: 'jr-store', name: 'Order In: Corner Store', group: 'journeys',
    blurb: 'Snacks and essentials: phone, store in the middle, a driver, your door.',
    backdrop: 'city', prop: 'journey-store', propX: 0.7, hero: { kind: 'kid' }, action: 'charge',
    journey: { store: 'Your Store', glyph: '🏪', item: '🛒' },
    finale: { type: 'card', palette: 'amber', word: 'At your door', note: 'Fresh picks from the shelf' }, timing: T
  });
  S.push({
    id: 'jr-seven', name: 'Order In: Tri-colour Store', group: 'journeys',
    blurb: 'Orange, green and red stripes: a corner-store run from phone to door. Rename it to any store.',
    backdrop: 'city', prop: 'journey-seven', propX: 0.7, hero: { kind: 'kid' }, action: 'charge',
    journey: { store: '7-Eleven', glyph: '🥤', item: '🥤' },
    finale: { type: 'card', palette: 'amber', word: 'Grab and go', note: 'Fresh picks from the shelf' }, timing: T
  });
  S.push({
    id: 'jr-parcel', name: 'Order In: Parcel', group: 'journeys',
    blurb: 'Warehouse to doorstep with a van instead of a scooter.',
    backdrop: 'city', prop: 'journey-parcel', propX: 0.7, hero: { kind: 'kid' }, action: 'charge',
    journey: { store: 'Your Warehouse', glyph: '📦', item: '📦' },
    finale: { type: 'card', palette: 'ice', word: 'Delivered', note: 'Your box has landed' }, timing: T
  });

  FUSE.Journey = { markup: markup, update: update, presets: PRESETS };
})(window);
