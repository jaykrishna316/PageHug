/* PageHugg home. One scroll-scrubbed hero: the bear walks along the ground strip, hugs a web page
   and the page comes alive. Plus smooth scrolling (Lenis) and the stories list. */
(function () {
  'use strict';

  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.querySelector('.hug');
  var gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;

  /* ---------- stories list (from the engine's scenes) ---------- */
  (function stories() {
    var list = document.getElementById('storyList');
    var scenes = window.FUSE && window.FUSE.scenes;
    if (!list || !scenes) return;
    var pick = scenes.filter(function (s) { return s.name && s.blurb; }).slice(0, 7);
    pick.forEach(function (s) {
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.href = '#templates';
      var n = document.createElement('span'); n.className = 'story-list__name'; n.textContent = s.name;
      var b = document.createElement('span'); b.className = 'story-list__blurb'; b.textContent = s.blurb;
      a.appendChild(n); a.appendChild(b); li.appendChild(a); list.appendChild(li);
    });
    document.querySelectorAll('[data-story-count]').forEach(function (el) { el.textContent = scenes.length; });
  })();

  /* ---------- copy button ---------- */
  var copyBtn = document.getElementById('copyCode');
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      var src = document.querySelector('[data-copy-source]');
      var text = src ? src.innerText : '';
      var done = function () { copyBtn.textContent = 'Copied'; setTimeout(function () { copyBtn.textContent = 'Copy'; }, 1500); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, done); else done();
    });
  }

  if (!root || !gsap || !ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  /* ---------- hero scene ---------- */
  var H = 620, GROUND = 520, CYCLES = 7;
  var svg = root.querySelector('.hug__svg');
  var $ = function (sel) { return svg.querySelector(sel); };
  var el = {
    sun: $('.sun'), clouds: Array.prototype.slice.call(svg.querySelectorAll('.cloud')),
    ground: $('.ground'), edge: $('.ground-edge'),
    bear: $('.bear'), back: $('.bear-back'),
    legN: $('.leg--near .swing'), legF: $('.leg--far .swing'),
    armN: $('.arm--near'), armF: $('.arm--far'),
    page: $('.page'), inner: $('.page__inner'),
    img: $('.skel-img'), title: $('.skel-title'), lines: Array.prototype.slice.call(svg.querySelectorAll('.skel-line')),
    btn: $('.skel-btn'), face: $('.page__face'),
    hearts: Array.prototype.slice.call(svg.querySelectorAll('.heart')), hint: root.querySelector('.hug__hint')
  };

  var W = 1600, pageX = 1100, startX = -200, standX = 800;
  var s = null;           // animated state
  var tl = null, st = null;

  var interp = gsap.utils.interpolate;
  function setT(node, str) { node.setAttribute('transform', str); }

  function render() {
    var phase = s.step * CYCLES * Math.PI * 2;
    var sw = Math.sin(phase) * s.walking;
    var bob = -Math.abs(Math.cos(phase)) * 6 * s.walking;
    setT(el.bear, 'translate(' + s.x + ' ' + (GROUND + bob) + ')');
    setT(el.back, 'translate(' + s.x + ' ' + (GROUND + bob) + ')');
    setT(el.legN, 'rotate(' + (sw * 26) + ')');
    setT(el.legF, 'rotate(' + (-sw * 26) + ')');
    setT(el.armN, 'rotate(' + (-sw * 24 * (1 - s.hug) + (-98) * s.hug) + ')');
    setT(el.armF, 'rotate(' + (sw * 24 * (1 - s.hug) + (-78) * s.hug) + ')');

    var sx = 1 - 0.06 * s.squish, sy = 1 + 0.03 * s.squish;
    setT(el.inner, 'rotate(' + (-2 * s.squish) + ') scale(' + sx + ' ' + sy + ')');
    el.title.setAttribute('fill', interp('#cdd3f5', '#101226', s.wake));
    el.lines.forEach(function (l) { l.setAttribute('fill', interp('#cdd3f5', '#8c97f5', s.wake)); });
    el.btn.setAttribute('fill', interp('#cdd3f5', '#ff9eb5', s.wake));
    el.img.setAttribute('fill', interp('#e9ecff', '#ffd84d', s.wake));
    el.face.setAttribute('opacity', s.face);

    setT(el.sun, 'translate(' + (W * 0.80) + ' ' + (GROUND + 120 - 330 * s.sun) + ')');
    el.clouds.forEach(function (c, i) {
      var bx = +c.getAttribute('data-x') * W, by = +c.getAttribute('data-y');
      setT(c, 'translate(' + (bx - 70 * s.cloud * (1 + i * 0.4)) + ' ' + by + ')');
    });
    s.hearts.forEach(function (h, i) {
      var node = el.hearts[i], p = h.p;
      if (p <= 0) { node.setAttribute('opacity', 0); return; }
      var rise = 1 - Math.pow(1 - Math.min(p, 1), 2);
      var op = p < 0.7 ? 1 : Math.max(0, 1 - (p - 0.7) / 0.3);
      var sc = 0.5 + 0.9 * Math.sin(Math.min(p, 1) * Math.PI * 0.6);
      setT(node, 'translate(' + (pageX + (i - 3) * 38) + ' ' + (GROUND - 330 - rise * (140 + (i % 3) * 56)) + ') scale(' + sc + ') rotate(' + ((i - 3) * 9) + ')');
      node.setAttribute('opacity', op);
    });
  }

  function build() {
    var box = svg.getBoundingClientRect();
    if (!box.width || !box.height) return false;
    if (st) { st.kill(true); st = null; }
    if (tl) { tl.kill(); tl = null; }

    W = Math.max(480, Math.round(H * box.width / box.height));
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    el.ground.setAttribute('width', W);
    el.edge.setAttribute('width', W);
    pageX = Math.round(W * 0.71);
    startX = -220;
    standX = pageX - 140 - 78;
    setT(el.page, 'translate(' + pageX + ' ' + GROUND + ')');

    s = { x: startX, step: 0, walking: 0, hug: 0, squish: 0, wake: 0, face: 0, sun: 0, cloud: 0, hearts: [] };
    for (var i = 0; i < el.hearts.length; i++) s.hearts.push({ p: 0 });

    tl = gsap.timeline({ paused: true, defaults: { ease: 'none' }, onUpdate: render });
    tl.to(s, { x: standX, duration: 5.6 }, 0)
      .to(s, { step: 1, duration: 5.6 }, 0)
      .to(s, { walking: 1, duration: 0.5 }, 0)
      .to(s, { walking: 0, duration: 0.4 }, 5.3)
      .to(s, { sun: 1, duration: 10 }, 0)
      .to(s, { cloud: 1, duration: 10 }, 0)
      .to(el.hint, { opacity: 0, duration: 0.4 }, 0.3)
      .to(s, { hug: 1, duration: 1.1, ease: 'back.out(1.7)' }, 6.1)
      .to(s, { squish: 1, duration: 0.9, ease: 'elastic.out(1,0.5)' }, 7.1)
      .to(s, { wake: 1, duration: 1.2 }, 7.2)
      .to(s, { face: 1, duration: 0.4 }, 7.7);
    s.hearts.forEach(function (h, i) {
      tl.to(h, { p: 1, duration: 1.3, ease: 'power1.out' }, 8 + i * 0.13);
    });
    tl.set({}, {}, 10);

    if (reduced) {
      tl.progress(0.9);
      render();
      return true;
    }
    st = ScrollTrigger.create({ trigger: root, start: 'top top', end: '+=260%', pin: true, scrub: 0.5, animation: tl, invalidateOnRefresh: true });
    tl.progress(0); render();
    return true;
  }

  /* ---------- smooth scrolling (home view only) ---------- */
  var lenis = null, tick = null;
  function startLenis() {
    if (lenis || reduced || !window.Lenis) return;
    lenis = new window.Lenis({ lerp: 0.1, wheelMultiplier: 1 });
    lenis.on('scroll', ScrollTrigger.update);
    tick = function (t) { if (lenis) lenis.raf(t * 1000); };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
  }
  function stopLenis() {
    if (!lenis) return;
    gsap.ticker.remove(tick);
    lenis.destroy(); lenis = null; tick = null;
  }

  function onView() {
    var home = document.body.getAttribute('data-view') === 'home';
    if (home) { startLenis(); if (!st && !reduced) build(); }
    else { stopLenis(); }
    requestAnimationFrame(function () { ScrollTrigger.refresh(); });
  }

  var resizeTimer = 0, lastW = window.innerWidth;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      if (document.body.getAttribute('data-view') !== 'home') return;
      if (Math.abs(window.innerWidth - lastW) < 40 && !reduced) { ScrollTrigger.refresh(); return; }
      lastW = window.innerWidth; build();
    }, 180);
  });
  window.addEventListener('hashchange', function () { setTimeout(onView, 0); });

  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  build();
  onView();
  window.PageHuggHero = { timeline: function () { return tl; }, render: render };
})();
