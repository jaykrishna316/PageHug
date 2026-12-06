/* PageHugg landing: this page carries two PageHuggs that tell different stories.
   - Bottom strip (SVG): a bear builds a small copy of this page from five blocks, it wakes up, he hugs it.
   - Side strip (canvas): a sky lantern is let go above a village and rises past birds, clouds and the moon
     to the Great Bear constellation, where it becomes the last star.
   - At the very end, hundreds of lanterns rise across the whole screen.
   Every position is a function of scroll progress, so everything rewinds. Only flicker and sway use the clock. */
(function () {
  'use strict';
  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function seg(p, a, b) { return clamp((p - a) / (b - a), 0, 1); }
  function smooth(t) { return t * t * (3 - 2 * t); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function setT(n, s) { if (n) n.setAttribute('transform', s); }
  function $(id) { return document.getElementById(id); }
  function rnd(seed) { var x = Math.sin(seed * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  /* =====================================================================
     BOTTOM STRIP: the bear builds the page
     ===================================================================== */
  function bearBack() {
    return '<g class="b-back"><g transform="translate(24 -166)"><g class="arm-f"><rect x="-14" y="0" width="28" height="84" rx="14" fill="#8F5A31"/></g></g></g>';
  }
  function bearFront() {
    return '<g class="b-front">' +
      '<g transform="translate(-20 -72)"><g class="leg-f"><rect x="-13" y="0" width="26" height="56" rx="13" fill="#8F5A31"/><ellipse cx="8" cy="62" rx="24" ry="10" fill="#5E361D"/></g></g>' +
      '<ellipse cx="0" cy="-128" rx="62" ry="70" fill="#A86B3C"/><ellipse cx="18" cy="-120" rx="34" ry="46" fill="#EBC08F"/>' +
      '<g transform="translate(22 -72)"><g class="leg-n"><rect x="-13" y="0" width="26" height="56" rx="13" fill="#A86B3C"/><ellipse cx="8" cy="62" rx="24" ry="10" fill="#6B3F23"/></g></g>' +
      '<path d="M-56 -188 Q2 -164 64 -190 L58 -166 Q2 -142 -50 -166 Z" fill="#c2452d"/>' +
      '<g class="carry" opacity="0"><rect x="56" y="-206" width="78" height="58" rx="10" fill="#f1e6cf"/><rect x="56" y="-206" width="78" height="12" rx="6" fill="rgba(0,0,0,.18)"/></g>' +
      '<g transform="translate(24 -166)"><g class="arm-n"><rect x="-14" y="0" width="28" height="84" rx="14" fill="#B97A47"/></g></g>' +
      '<circle cx="-40" cy="-286" r="24" fill="#A86B3C"/><circle cx="-40" cy="-286" r="12" fill="#EBC08F"/>' +
      '<circle cx="36" cy="-292" r="24" fill="#A86B3C"/><circle cx="36" cy="-292" r="12" fill="#EBC08F"/>' +
      '<circle cx="0" cy="-236" r="64" fill="#A86B3C"/><ellipse cx="30" cy="-216" rx="32" ry="24" fill="#EBC08F"/>' +
      '<ellipse cx="52" cy="-224" rx="11" ry="8" fill="#101226"/>' +
      '<path d="M40 -206 Q50 -197 60 -208" fill="none" stroke="#101226" stroke-width="4" stroke-linecap="round"/>' +
      '<g class="b-eyes"><circle cx="22" cy="-244" r="8" fill="#101226"/><circle cx="24" cy="-247" r="2.6" fill="#fff"/>' +
      '<circle cx="-6" cy="-246" r="7" fill="#101226"/><circle cx="-4.5" cy="-248.5" r="2.2" fill="#fff"/></g>' +
      '<circle cx="8" cy="-214" r="9" fill="#FF9EB5" opacity=".7"/>' +
      '</g>';
  }

  var H = 470, GROUND = 438;
  var COLORS = ['#f1e6cf', '#f2a03d', '#9fb3ff', '#ff9eb5', '#4a3f78'];
  var CAPS = [
    [0, 'Once, there was a bear with a pile of blocks.'], [0.09, 'First, he laid the frame.'],
    [0.195, 'Then a hero, bright as a lamp.'], [0.32, 'A row for the demos.'], [0.445, 'A row for the library.'],
    [0.57, 'And a footer to stand on.'], [0.66, 'The page opened its eyes.'], [0.7, 'He hugged it, just to be sure.'],
    [0.8, 'Then the page wanted to show off its friends.'], [0.94, 'So out came every story in the library.']
  ];
  var T0 = 0.03, TL = 0.125, TRIPS = 5;
  var hs = $('hsvg'), cap = $('hcap');
  var W = 1600, pageX = 1200, pileX = 160, standX = 980, h = {};

  function hills(y0, amp, step, seed) {
    var d = 'M0 ' + GROUND + ' L0 ' + y0;
    for (var x = 0, i = 0; x <= W + step; x += step, i++) {
      var y = y0 - amp * rnd(seed + i);
      d += ' Q' + (x + step / 2) + ' ' + (y - amp * 0.6) + ' ' + (x + step) + ' ' + (y0 - amp * 0.3 * rnd(seed + i + 50));
    }
    return d + ' L' + (W + step) + ' ' + GROUND + ' Z';
  }

  function buildH() {
    var box = hs.getBoundingClientRect(); if (!box.width) return;
    W = Math.max(560, Math.round(H * box.width / box.height));
    hs.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    pageX = Math.round(W * (W > 1400 ? 0.68 : 0.74));
    pileX = Math.round(Math.min(W * 0.12, 260));
    standX = pageX - 140 - 78;
    var i, pile = '', stars = '', flies = '', hearts = '';
    for (i = 0; i < TRIPS; i++) pile += '<rect class="pile-b" x="' + (pileX - 39 + (i % 2) * 6) + '" y="' + (GROUND - 46 - i * 48) + '" width="78" height="46" rx="9" fill="' + COLORS[TRIPS - 1 - i] + '"/>';
    for (i = 0; i < Math.round(W / 70); i++) stars += '<circle class="hstar" cx="' + (rnd(i) * W).toFixed(0) + '" cy="' + (10 + rnd(i + 99) * 110).toFixed(0) + '" r="' + (1 + rnd(i + 7) * 1.8).toFixed(1) + '" fill="#f1e6cf"/>';
    for (i = 0; i < 9; i++) flies += '<g class="fly"><circle r="10" fill="#ffd27a" opacity=".16"/><circle r="2.6" fill="#ffe7a8"/></g>';
    for (i = 0; i < 7; i++) hearts += '<use class="heart" href="#ph-heart" fill="' + (i % 2 ? '#f2a03d' : '#ff9eb5') + '" opacity="0"/>';
    hs.innerHTML =
      '<defs><path id="ph-heart" d="M0 10 C-26 -8 -18 -30 0 -16 C18 -30 26 -8 0 10Z"/>' +
      '<linearGradient id="ph-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2466"/><stop offset=".45" stop-color="#8e3f72"/><stop offset=".78" stop-color="#e2744a"/><stop offset="1" stop-color="#f7b062"/></linearGradient>' +
      '<radialGradient id="ph-spot" cx="50%" cy="100%" r="70%"><stop offset="0" stop-color="#f2a03d" stop-opacity=".38"/><stop offset="1" stop-color="#f2a03d" stop-opacity="0"/></radialGradient></defs>' +
      '<rect x="0" y="-40" width="' + W + '" height="' + (GROUND + 40) + '" fill="url(#ph-sky)"/>' + stars +
      '<circle cx="' + Math.round(W * 0.42) + '" cy="' + (GROUND - 70) + '" r="70" fill="#ffd49a" opacity=".55"/><circle cx="' + Math.round(W * 0.42) + '" cy="' + (GROUND - 70) + '" r="130" fill="#ffd49a" opacity=".12"/>' +
      '<path d="' + hills(GROUND - 70, 60, 240, 3) + '" fill="#5a2f5e"/>' +
      '<path d="' + hills(GROUND - 30, 40, 170, 41) + '" fill="#3a1d45"/>' +
      '<rect x="0" y="' + GROUND + '" width="' + W + '" height="' + (H - GROUND) + '" fill="#22112c"/>' +
      '<rect x="0" y="' + GROUND + '" width="' + W + '" height="3" fill="#e7c27a" opacity=".45"/>' +
      '<ellipse class="spot" cx="' + pageX + '" cy="' + GROUND + '" rx="260" ry="420" fill="url(#ph-spot)" opacity=".4"/>' +
      flies + '<g class="pile">' + pile + '</g>' + bearBack() +
      '<g class="page" transform="translate(' + pageX + ' ' + GROUND + ')"><g class="page-in">' +
        '<rect x="-140" y="-380" width="280" height="380" rx="20" fill="none" stroke="#e7c27a" stroke-opacity=".45" stroke-width="3" stroke-dasharray="12 10" class="scaffold"/>' +
        '<g class="pc"><rect x="-140" y="-380" width="280" height="380" rx="20" fill="#f1e6cf"/><rect x="-140" y="-380" width="280" height="44" rx="20" fill="#2b2250"/><rect x="-140" y="-356" width="280" height="20" fill="#2b2250"/><circle cx="-114" cy="-358" r="6" fill="#ff9eb5"/><circle cx="-94" cy="-358" r="6" fill="#f2a03d"/><circle cx="-74" cy="-358" r="6" fill="#9fb3ff"/></g>' +
        '<g class="pc"><rect x="-116" y="-318" width="232" height="104" rx="14" fill="#f2a03d"/></g>' +
        '<g class="face" opacity="0"><g class="p-eyes"><circle cx="-34" cy="-272" r="9" fill="#101226"/><circle cx="34" cy="-272" r="9" fill="#101226"/></g><circle cx="-62" cy="-252" r="10" fill="#ff9eb5" opacity=".85"/><circle cx="62" cy="-252" r="10" fill="#ff9eb5" opacity=".85"/><path d="M-24 -250 Q0 -226 24 -250" fill="none" stroke="#101226" stroke-width="7" stroke-linecap="round"/></g>' +
        '<g class="pc"><rect x="-116" y="-200" width="72" height="52" rx="9" fill="#9fb3ff"/><rect x="-36" y="-200" width="72" height="52" rx="9" fill="#9fb3ff"/><rect x="44" y="-200" width="72" height="52" rx="9" fill="#9fb3ff"/></g>' +
        '<g class="pc"><rect x="-116" y="-136" width="52" height="34" rx="7" fill="#ff9eb5"/><rect x="-56" y="-136" width="52" height="34" rx="7" fill="#ff9eb5"/><rect x="4" y="-136" width="52" height="34" rx="7" fill="#ff9eb5"/><rect x="64" y="-136" width="52" height="34" rx="7" fill="#ff9eb5"/></g>' +
        '<g class="pc"><rect x="-140" y="-74" width="280" height="74" rx="20" fill="#4a3f78"/><rect x="-140" y="-74" width="280" height="30" fill="#4a3f78"/><rect x="-116" y="-50" width="96" height="24" rx="12" fill="#f2a03d"/></g>' +
      '</g></g>' + hearts + bearFront();
    h = {
      front: hs.querySelector('.b-front'), back: hs.querySelector('.b-back'),
      legN: hs.querySelector('.leg-n'), legF: hs.querySelector('.leg-f'), armN: hs.querySelector('.arm-n'), armF: hs.querySelector('.arm-f'),
      carry: hs.querySelector('.carry'), carryFill: hs.querySelector('.carry rect'),
      pile: Array.prototype.slice.call(hs.querySelectorAll('.pile-b')).reverse(),
      pcs: Array.prototype.slice.call(hs.querySelectorAll('.pc')), face: hs.querySelector('.face'), pEyes: hs.querySelector('.p-eyes'), bEyes: hs.querySelector('.b-eyes'),
      inner: hs.querySelector('.page-in'), scaffold: hs.querySelector('.scaffold'), spot: hs.querySelector('.spot'),
      hearts: Array.prototype.slice.call(hs.querySelectorAll('.heart')),
      stars: Array.prototype.slice.call(hs.querySelectorAll('.hstar')), flies: Array.prototype.slice.call(hs.querySelectorAll('.fly'))
    };
  }

  function bearState(p) {
    var s = { x: pileX + 90, face: 1, walk: 0, carry: 0, carryCol: 0, arms: 0, hug: 0, placed: 0, partial: 0, taken: 0 };
    if (p < T0) return s;
    for (var i = 0; i < TRIPS; i++) {
      var a = T0 + i * TL, u = (p - a) / TL;
      if (u < 0) break;
      s.taken = i + 1; s.carryCol = i;
      if (u >= 1) { s.placed = i + 1; s.x = (i === TRIPS - 1) ? standX : pileX + 90; s.face = 1; continue; }
      if (u < 0.08) { s.x = pileX + 90; s.carry = smooth(u / 0.08); s.arms = s.carry; }
      else if (u < 0.5) { s.x = lerp(pileX + 90, standX, smooth((u - 0.08) / 0.42)); s.carry = 1; s.arms = 1; s.walk = 1; }
      else if (u < 0.6) { s.x = standX; var k = (u - 0.5) / 0.1; s.carry = 1 - k; s.arms = 1 - k; s.placed = i; s.partial = k; }
      else { s.placed = i + 1; if (i === TRIPS - 1) s.x = standX; else { s.x = lerp(standX, pileX + 90, smooth((u - 0.6) / 0.4)); s.face = -1; s.walk = 1; } }
      return s;
    }
    s.x = standX; s.placed = TRIPS;
    s.hug = smooth(seg(p, 0.7, 0.73)) * (1 - smooth(seg(p, 0.765, 0.79)));
    return s;
  }

  function renderH(p, t) {
    if (!h.front) return;
    var s = bearState(p);
    var phase = s.x * 0.045, sw = Math.sin(phase) * s.walk, bob = -Math.abs(Math.cos(phase)) * 6 * s.walk;
    var breathe = s.walk ? 0 : Math.sin(t * 1.6) * 1.5;
    var tr = 'translate(' + s.x.toFixed(1) + ' ' + (GROUND + bob).toFixed(1) + ') scale(' + s.face + ' ' + (1 + breathe * 0.004).toFixed(4) + ')';
    setT(h.front, tr); setT(h.back, tr);
    setT(h.legN, 'rotate(' + (sw * 26).toFixed(1) + ')'); setT(h.legF, 'rotate(' + (-sw * 26).toFixed(1) + ')');
    var swing = (1 - s.arms) * (1 - s.hug) * 24;
    setT(h.armN, 'rotate(' + (-sw * swing - 80 * s.arms - 98 * s.hug).toFixed(1) + ')');
    setT(h.armF, 'rotate(' + (sw * swing - 80 * s.arms - 78 * s.hug).toFixed(1) + ')');
    h.carry.setAttribute('opacity', s.carry.toFixed(2));
    h.carryFill.setAttribute('fill', COLORS[s.carryCol]);
    h.pile.forEach(function (b, i) { b.setAttribute('opacity', i < s.taken ? 0 : 1); });
    h.pcs.forEach(function (g, i) {
      var q = i < s.placed ? 1 : (i === s.placed ? s.partial : 0);
      g.setAttribute('opacity', q.toFixed(2));
      g.setAttribute('transform', 'scale(' + (0.7 + 0.3 * smooth(q) + (q > 0 && q < 1 ? 0.06 * Math.sin(q * Math.PI) : 0)).toFixed(3) + ')');
    });
    h.scaffold.setAttribute('opacity', s.placed ? 0 : 1);
    var wake = smooth(seg(p, 0.66, 0.7)), look = smooth(seg(p, 0.8, 0.86));
    h.face.setAttribute('opacity', wake.toFixed(2));
    setT(h.pEyes, 'translate(' + (6 * look).toFixed(1) + ' ' + (-8 * look).toFixed(1) + ')');
    setT(h.bEyes, 'translate(' + (4 * look).toFixed(1) + ' ' + (-7 * look).toFixed(1) + ')');
    h.spot.setAttribute('opacity', (0.3 + 0.7 * wake).toFixed(2));
    var squish = Math.sin(seg(p, 0.72, 0.76) * Math.PI);
    setT(h.inner, 'rotate(' + (-2 * squish).toFixed(2) + ') scale(' + (1 - 0.06 * squish).toFixed(3) + ' ' + (1 + 0.03 * squish).toFixed(3) + ') translate(0 ' + (-10 * Math.sin(wake * Math.PI)).toFixed(1) + ')');
    h.hearts.forEach(function (n, i) {
      var q = seg(p, 0.72 + i * 0.006, 0.79 + i * 0.006);
      if (q <= 0 || q >= 1) { n.setAttribute('opacity', 0); return; }
      var rise = 1 - Math.pow(1 - q, 2);
      n.setAttribute('opacity', (q < 0.7 ? 1 : 1 - (q - 0.7) / 0.3).toFixed(2));
      setT(n, 'translate(' + (pageX + (i - 3) * 40) + ' ' + (GROUND - 390 - rise * (150 + (i % 3) * 50)).toFixed(1) + ') scale(' + (0.6 + 0.8 * Math.sin(q * Math.PI * 0.6)).toFixed(2) + ')');
    });
    h.stars.forEach(function (n, i) { n.setAttribute('opacity', (0.25 + 0.45 * (0.5 + 0.5 * Math.sin(t * (0.8 + rnd(i) * 1.6) + i))).toFixed(2)); });
    h.flies.forEach(function (n, i) {
      var fx = (rnd(i + 3) * W + Math.sin(t * 0.3 + i) * 80 + t * 12 * (rnd(i) - 0.5)) % W, fy = GROUND - 40 - rnd(i + 20) * 150 + Math.sin(t * 0.9 + i * 2) * 18;
      setT(n, 'translate(' + ((fx + W) % W).toFixed(0) + ' ' + fy.toFixed(0) + ')');
      n.setAttribute('opacity', (0.3 + 0.7 * Math.max(0, Math.sin(t * 1.3 + i * 1.7))).toFixed(2));
    });
    var c = CAPS[0][1];
    for (var k = 0; k < CAPS.length; k++) if (p >= CAPS[k][0]) c = CAPS[k][1];
    if (cap.textContent !== c) cap.textContent = c;
  }

  /* =====================================================================
     THE ENDING: when the page is finished, every story in the library bursts out of the bear's page
     and lands across the screen around the name, like the "products scatter" ending. Each tile plays its story.
     It runs each time the reader reaches the end, and clears if they scroll back up.
     ===================================================================== */
  var TPL = window.PH_TEMPLATES || [];
  var stage = $('scatter'), word = $('finaleWord'), veil = $('veil');
  var armed = true, live = false, tiles = [];
  function buildSky() { if (live) { clearShow(); armed = true; } }
  function pageOrigin() {
    var r = hs.getBoundingClientRect();
    return { x: r.left + (pageX / W) * r.width, y: r.top + ((GROUND - 220) / H) * r.height };
  }
  function slots(n, tw, th) {
    var SW = innerWidth, SH = innerHeight, top = 76, bottom = SH - (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hs')) || 170) - 70;
    var gx = tw + 26, gy = th + 30, cols = Math.max(2, Math.floor((SW - 32) / gx)), rows = Math.max(2, Math.floor((bottom - top) / gy));
    var ox = (SW - cols * gx) / 2 + 13, oy = top + ((bottom - top) - rows * gy) / 2;
    var a1 = word.querySelector('.finale-word__name').getBoundingClientRect(), a2 = word.querySelector('.finale-word__line').getBoundingClientRect();
    var keep = { l: Math.min(a1.left, a2.left) - 14, r: Math.max(a1.right, a2.right) + 14, t: a1.top - 10, b: a2.bottom + 12 };
    var out = [];
    for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
      var x = ox + c * gx, y = oy + r * gy;
      if (x + tw > keep.l && x < keep.r && y + th > keep.t && y < keep.b) continue;
      out.push({ x: x, y: y, d: Math.hypot(x + tw / 2 - SW / 2, y + th / 2 - SH / 2) });
    }
    out.sort(function (a, b) { return a.d - b.d; });     // fill nearest the name first
    return out.slice(0, n).sort(function () { return Math.random() - 0.5; });
  }
  function startShow() {
    armed = false; live = true;
    var small = innerWidth < 700, list = TPL.slice(0, small ? 12 : TPL.length);
    var tw = small ? 112 : 176, th, spots;
    do { th = Math.round(tw * 0.62); spots = slots(list.length, tw, th); tw -= 6; } while (spots.length < list.length && tw > (small ? 76 : 112));
    tw += 6;
    var o = pageOrigin();
    veil.classList.add('is-on'); word.classList.add('is-on');
    tiles = list.slice(0, spots.length).map(function (t, i) {
      var s = spots[i], a = document.createElement('a');
      a.className = 'tile'; a.href = 'demos/player.html?story=' + encodeURIComponent(t.id);
      a.style.width = tw + 'px';
      a.innerHTML = '<img alt="" width="' + tw + '" height="' + Math.round(th * 0.72) + '"><span></span>';
      a.querySelector('img').src = 'assets/tpl/' + t.id + '.jpg';
      a.querySelector('span').textContent = t.name;
      a.setAttribute('aria-label', 'Play ' + t.name);
      stage.appendChild(a);
      var rot = (Math.random() - 0.5) * 14, sx = o.x - tw / 2, sy = o.y - th / 2;
      var dx = s.x + (Math.random() - 0.5) * 14, dy = s.y + (Math.random() - 0.5) * 12;
      var peak = Math.min(sy, dy) - 120 - Math.random() * 160;
      if (reduced || !a.animate) { a.style.transform = 'translate(' + dx + 'px,' + dy + 'px) rotate(' + rot + 'deg)'; a.style.opacity = 1; return a; }
      var anim = a.animate([
        { transform: 'translate(' + sx + 'px,' + sy + 'px) scale(.15) rotate(0deg)', opacity: 0 },
        { transform: 'translate(' + ((sx + dx) / 2) + 'px,' + peak + 'px) scale(.8) rotate(' + (rot * 3) + 'deg)', opacity: 1, offset: 0.45 },
        { transform: 'translate(' + dx + 'px,' + (dy + 10) + 'px) scale(1.04) rotate(' + (rot * 0.6) + 'deg)', offset: 0.85 },
        { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(1) rotate(' + rot + 'deg)', opacity: 1 }
      ], { duration: 1100 + Math.random() * 300, delay: 250 + i * 90, easing: 'cubic-bezier(.3,.6,.4,1)', fill: 'both' });
      a.style.setProperty('--rot', rot + 'deg');
      return a;
    });
  }
  function clearShow() {
    live = false;
    tiles.forEach(function (t) { t.remove(); }); tiles = [];
    veil.classList.remove('is-on'); word.classList.remove('is-on');
  }
  function renderSky() {
    if (!armed && target < 0.86) { clearShow(); armed = true; }
    if (armed && target >= 0.965) startShow();
  }

  /* =====================================================================
     LOOP, SCROLL, CAROUSELS
     ===================================================================== */
  var target = 0, shown = 0, t0 = performance.now(), nav = $('nav');
  function readScroll() {
    var max = document.documentElement.scrollHeight - innerHeight;
    target = max > 0 ? clamp(scrollY / max, 0, 1) : 0;
    nav.classList.toggle('is-solid', scrollY > 40);
  }
  var copyBtn = $('copySnippet');
  if (copyBtn) copyBtn.addEventListener('click', function () {
    var txt = $('snippetCode').textContent, done = function (m) { copyBtn.textContent = m; setTimeout(function () { copyBtn.textContent = 'Copy'; }, 1600); };
    try { navigator.clipboard.writeText(txt).then(function () { done('Copied'); }, function () { done('Select and copy'); }); } catch (e) { done('Select and copy'); }
  });

  /* ---------- keep-scrolling cue ---------- */
  var cueEl = $('cue'), cueText = $('cueText'), cueBar = $('cueBar'), cueLast = '';
  var CUES = [[0, 'Scroll to begin the story'], [0.04, 'Keep scrolling. He is building.'], [0.35, 'Keep going, the page is taking shape'],
    [0.62, 'Nearly done. Keep scrolling.'], [0.82, 'Scroll to the very end'], [0.93, 'Just a little further']];
  function renderCue(p) {
    var hide = p >= 0.962 || live;
    cueEl.classList.toggle('is-hidden', hide);
    if (hide) return;
    var t = CUES[0][1];
    for (var i = 0; i < CUES.length; i++) if (p >= CUES[i][0]) t = CUES[i][1];
    if (t !== cueLast) { cueText.textContent = t; cueLast = t; }
    cueBar.style.width = (p * 100).toFixed(1) + '%';
  }
  cueEl.addEventListener('click', function () {
    var to = Math.min(document.documentElement.scrollHeight, scrollY + innerHeight * 0.85);
    if (window.__phLenis) window.__phLenis.scrollTo(to); else window.scrollTo({ top: to, behavior: reduced ? 'auto' : 'smooth' });
  });

  function frame(now) {
    var t = reduced ? 0 : (now - t0) / 1000;
    shown = reduced ? target : shown + (target - shown) * 0.2;
    if (Math.abs(shown - target) < 0.0002) shown = target;
    renderH(shown, t); renderSky(); renderCue(target);
    requestAnimationFrame(frame);
  }
  if (!reduced && window.Lenis) {
    var lenis = new window.Lenis({ lerp: 0.1, anchors: { offset: -80 } }); window.__phLenis = lenis;
    (function raf(tm) { lenis.raf(tm); requestAnimationFrame(raf); })(0);
  }

  function card(href, img, w, hgt, tag, name, blurb, go, cat) {
    var a = document.createElement('a');
    a.className = 'card'; a.href = href; a.setAttribute('role', 'listitem');
    if (cat) a.setAttribute('data-cat', cat);
    a.innerHTML = '<img loading="lazy" decoding="async" alt="" width="' + w + '" height="' + hgt + '">' +
      '<div class="card__body"><span class="card__tag"></span><span class="card__name"></span><span class="card__blurb"></span><span class="card__go"></span></div>';
    a.querySelector('img').src = img;
    a.querySelector('.card__tag').textContent = tag; a.querySelector('.card__name').textContent = name;
    a.querySelector('.card__blurb').textContent = blurb; a.querySelector('.card__go').textContent = go;
    return a;
  }
  var dt = $('demoTrack');
  (window.PH_DEMOS || []).forEach(function (d) { dt.appendChild(card(d.href, d.img, 1440, 900, 'Told by ' + d.tag, d.name, d.blurb, 'Visit the site', '')); });
  var tt = $('tplTrack');
  TPL.forEach(function (t, i) {
    tt.appendChild(card('demos/player.html?story=' + encodeURIComponent(t.id), 'assets/tpl/' + t.id + '.jpg', 1280, 230,
      'No. ' + (i + 1) + ', ' + (t.cat === 'legend' ? 'a legend' : 'for businesses') + ', ends with ' + t.end.toLowerCase(), t.name, t.blurb, 'Read it on a sample page', t.cat));
  });
  $('tplCount').textContent = TPL.length;

  function syncArrows(track) {
    var box = document.querySelector('.arrows[data-for="' + track.id + '"]'); if (!box) return;
    var b = box.querySelectorAll('button'), max = track.scrollWidth - track.clientWidth - 2;
    b[0].disabled = track.scrollLeft <= 2; b[1].disabled = track.scrollLeft >= max;
  }
  document.querySelectorAll('.arrows').forEach(function (box) {
    var track = $(box.getAttribute('data-for'));
    box.addEventListener('click', function (e) {
      var btn = e.target.closest('button'); if (!btn) return;
      var c = track.querySelector('.card:not([hidden])'), step = c ? c.getBoundingClientRect().width + 22 : 400;
      track.scrollBy({ left: +btn.getAttribute('data-dir') * step * (track.clientWidth > step * 2.2 ? 2 : 1), behavior: reduced ? 'auto' : 'smooth' });
    });
    track.addEventListener('scroll', function () { syncArrows(track); }, { passive: true });
    syncArrows(track);
  });
  document.querySelectorAll('.chip').forEach(function (chip) {
    chip.addEventListener('click', function () {
      var f = chip.getAttribute('data-filter'), n = 0;
      document.querySelectorAll('.chip').forEach(function (c) { c.setAttribute('aria-pressed', c === chip ? 'true' : 'false'); });
      tt.querySelectorAll('.card').forEach(function (c) { var on = f === 'all' || c.getAttribute('data-cat') === f; c.hidden = !on; if (on) n++; });
      $('tplCount').textContent = n; tt.scrollTo({ left: 0 }); syncArrows(tt);
    });
  });

  function build() { buildH(); buildSky(); readScroll(); shown = target; }
  var rt = 0;
  addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { build(); document.querySelectorAll('.track').forEach(syncArrows); }, 150); });
  addEventListener('scroll', readScroll, { passive: true });
  build();
  requestAnimationFrame(frame);
})();
