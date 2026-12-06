/* PageHugg design options. Three scenes, each driven only by scroll progress (0..1):
   A  Hug the page     - a figure walks in, wraps the page and the headline types itself
   B  Peel the edge    - the page's bottom edge peels back to reveal the PageHugg logo
   C  Sign buddy       - a figure hangs from the top edge and holds a sign that changes */
(function (global) {
  'use strict';
  var FUSE = global.FUSE;
  if (!FUSE) return;

  var SCENES = {};
  var active = null;   // { scene, R }
  var hidden = [];

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function el(tag, cls, css) {
    var d = document.createElement(tag);
    d.className = 'hugg-node ' + (cls || '');
    if (css) d.style.cssText = css;
    return d;
  }
  function figure() {
    return '<svg viewBox="0 0 34 64" width="34" height="64" aria-hidden="true" style="overflow:visible">' +
      '<circle cx="17" cy="9" r="7" fill="#ffd7a8"/>' +
      '<rect x="11" y="18" width="12" height="22" rx="4" fill="#ff8a3d"/>' +
      '<g class="hugg-armL" style="transform-origin:12px 22px"><line x1="12" y1="22" x2="4" y2="36" stroke="#ffd7a8" stroke-width="4" stroke-linecap="round"/></g>' +
      '<g class="hugg-armR" style="transform-origin:22px 22px"><line x1="22" y1="22" x2="30" y2="36" stroke="#ffd7a8" stroke-width="4" stroke-linecap="round"/></g>' +
      '<line x1="14" y1="40" x2="11" y2="62" stroke="#2b2b3a" stroke-width="5" stroke-linecap="round"/>' +
      '<line x1="20" y1="40" x2="23" y2="62" stroke="#2b2b3a" stroke-width="5" stroke-linecap="round"/>' +
      '</svg>';
  }
  function setPhase(text) {
    var ph = document.querySelector('.stage__phase');
    if (ph && ph.textContent !== text) ph.textContent = text;
  }
  function hideStageActors(on) {
    var st = document.querySelector('.stage');
    if (!st) return;
    if (on) {
      ['.stage__actors', '.stage__fx'].forEach(function (sel) {
        var n = st.querySelector(sel);
        if (n && hidden.indexOf(n) < 0) { n.style.display = 'none'; hidden.push(n); }
      });
    } else {
      hidden.forEach(function (n) { n.style.display = ''; });
      hidden = [];
    }
  }
  function teardown() {
    if (active && active.R && active.R.nodes) {
      active.R.nodes.forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
    }
    active = null;
    hideStageActors(false);
  }
  function mount(scene) {
    var st = document.querySelector('.stage');
    var sc = st && st.querySelector('.scenery');
    if (!sc) return;
    teardown();
    document.body.setAttribute('data-scene', scene.id);
    hideStageActors(true);
    var R = { nodes: [] };
    var add = function (n) { R.nodes.push(n); sc.appendChild(n); };
    scene.build(R, add);
    active = { scene: scene, R: R };
    scene.update(R, 0);
  }

  function def(id, name, blurb, build, update) {
    SCENES[id] = { id: id, build: build, update: update };
    FUSE.scenes.push({
      id: id, name: name, blurb: blurb,
      backdrop: 'night', prop: 'fuse', propX: 0.5,
      hero: { kind: 'kid' }, action: 'candles',
      finale: { type: 'confetti', word: 'PageHugg' },
      timing: { lightStart: 0, fuseBurn: 0.6, finaleAt: 0.965 }
    });
  }

  /* ---------- A: Hug the page ---------------------------------------------- */
  var HEADLINE = 'Hug your page.';
  def('pagehugg-hug', 'PageHugg A · Hug the page',
    'A figure walks in, hugs a web page and the headline types itself.',
    function (R, add) {
      R.card = el('div', 'hugg-card', 'position:absolute;left:58%;bottom:16%;width:22%;height:60%;background:#f4efe6;border-radius:8px;box-shadow:0 10px 30px rgba(0,0,0,.35);padding:10px;box-sizing:border-box;overflow:hidden;');
      R.title = el('div', '', 'font:700 13px/1.2 "Space Grotesk",system-ui,sans-serif;color:#1a1a24;margin-bottom:8px;min-height:16px;');
      R.card.appendChild(R.title);
      R.lines = [];
      for (var i = 0; i < 6; i++) {
        var ln = el('div', 'hugg-line', 'height:7px;border-radius:3px;background:#b9b2a4;margin:8px 0;width:' + (60 + ((i * 7) % 35)) + '%;');
        R.card.appendChild(ln);
        R.lines.push(ln);
      }
      R.walker = el('div', 'hugg-walker', 'position:absolute;bottom:8%;left:2%;width:34px;height:64px;');
      R.walker.innerHTML = figure();
      R.armR = R.walker.querySelector('.hugg-armR');
      R.word = el('div', 'hugg-word', 'position:absolute;left:50%;top:18%;transform:translateX(-50%);white-space:nowrap;padding:10px 22px;border-radius:14px;background:rgba(7,10,18,.9);border:1px solid rgba(255,179,107,.35);font:700 30px/1.1 "Space Grotesk",system-ui,sans-serif;color:#fff;opacity:0;box-shadow:0 10px 30px rgba(0,0,0,.4);');
      R.word.innerHTML = 'PageHugg <span style="font-weight:400;color:#ffb36b">your page, hugged.</span>';
      add(R.card); add(R.walker); add(R.word);
    },
    function (R, p) {
      var walkT = clamp(p / 0.3, 0, 1);
      R.walker.style.left = (2 + walkT * 50) + '%';
      R.walker.style.transform = 'translateY(' + (walkT < 1 ? -Math.abs(Math.sin(p * 60)) * 4 : 0) + 'px)';
      var hugT = clamp((p - 0.3) / 0.2, 0, 1);
      R.armR.style.transform = 'rotate(' + (-70 * hugT) + 'deg)';
      var typeT = clamp((p - 0.4) / 0.3, 0, 1);
      var n = Math.round(typeT * HEADLINE.length);
      R.title.textContent = HEADLINE.slice(0, n) + (typeT > 0 && typeT < 1 ? '|' : '');
      R.lines.forEach(function (ln, i) {
        ln.style.background = typeT > (i + 1) / (R.lines.length + 1) ? '#ff8a3d' : '#b9b2a4';
      });
      var wordT = clamp((p - 0.85) / 0.12, 0, 1);
      R.word.style.opacity = wordT;
      R.word.style.transform = 'translate(-50%,' + (10 * (1 - wordT)) + 'px)';
      setPhase(p < 0.3 ? 'WALKING OVER' : p < 0.7 ? 'HUGGING & TYPING' : p < 0.85 ? 'WRAPPED' : 'PAGEHUGG');
    });

  /* ---------- B: Peel the edge --------------------------------------------- */
  def('pagehugg-peel', 'PageHugg B · Peel the edge',
    'The page edge peels back, revealing the PageHugg logo underneath.',
    function (R, add) {
      R.logo = el('div', '', 'position:absolute;left:0;right:0;top:0;bottom:0;display:flex;align-items:center;justify-content:center;font:700 34px/1 "Space Grotesk",system-ui,sans-serif;color:#fff;text-align:center;');
      R.logo.innerHTML = 'PageHugg <span style="font-weight:400;margin-left:10px;color:#ffb36b">your page, hugged.</span>';
      R.sheet = el('div', 'hugg-sheet', 'position:absolute;left:4%;right:4%;top:14%;bottom:12%;background:#f4efe6;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.4);padding:14px;box-sizing:border-box;');
      for (var i = 0; i < 5; i++) {
        R.sheet.appendChild(el('div', '', 'height:8px;border-radius:4px;background:#b9b2a4;margin:12px 0;width:' + (55 + ((i * 9) % 40)) + '%;'));
      }
      R.curl = el('div', '', 'position:absolute;top:14%;width:44px;height:44px;background:linear-gradient(135deg,#fffaf0 50%,#d9ccb3 50%);border-radius:0 0 0 10px;box-shadow:-4px 6px 12px rgba(0,0,0,.35);opacity:0;');
      R.walker = el('div', 'hugg-walker', 'position:absolute;bottom:6%;left:2%;width:34px;height:64px;');
      R.walker.innerHTML = figure();
      add(R.logo); add(R.sheet); add(R.curl); add(R.walker);
    },
    function (R, p) {
      var peelT = clamp((p - 0.1) / 0.7, 0, 1);
      var edgeX = 4 + 92 * (1 - peelT);            // percent from left where the peel edge sits
      R.sheet.style.clipPath = 'inset(0 ' + (100 - edgeX) + '% 0 0)';
      R.curl.style.left = 'calc(' + edgeX + '% - 22px)';
      R.curl.style.opacity = peelT > 0 && peelT < 1 ? 1 : 0;
      var walkT = clamp(p / 0.1, 0, 1);
      var x = p < 0.1 ? 2 + walkT * 88 : edgeX - 2;
      R.walker.style.left = x + '%';
      R.walker.style.transform = 'translateY(' + (p < 0.1 ? -Math.abs(Math.sin(p * 60)) * 4 : 0) + 'px)';
      setPhase(p < 0.1 ? 'SLIDING IN' : p < 0.8 ? 'PEELING BACK' : 'REVEALED');
    });

  /* ---------- C: Sign buddy ------------------------------------------------ */
  var MSGS = ['Hi, I’m PageHugg', 'I clip onto your page', 'Scroll and I walk along', 'I hug your pages', 'Pick a scene below', 'Your page, hugged.'];
  def('pagehugg-clip', 'PageHugg C · Sign buddy',
    'A buddy hangs from the top edge and holds a sign that changes as you scroll.',
    function (R, add) {
      R.rope = el('div', '', 'position:absolute;top:0;width:2px;height:22%;background:#ffb36b;');
      R.clip = el('div', '', 'position:absolute;top:0;width:22px;height:12px;border-radius:0 0 4px 4px;background:#ff8a3d;transform:translateX(-50%);');
      R.walker = el('div', 'hugg-walker', 'position:absolute;top:22%;width:34px;height:64px;');
      R.walker.innerHTML = figure();
      R.armR = R.walker.querySelector('.hugg-armR');
      R.sign = el('div', 'hugg-sign', 'position:absolute;top:4%;transform:translateX(-30%);background:#f4efe6;color:#1a1a24;padding:10px 16px;border-radius:10px;font:600 15px/1.2 "Space Grotesk",system-ui,sans-serif;white-space:nowrap;box-shadow:0 10px 26px rgba(0,0,0,.4);');
      add(R.rope); add(R.clip); add(R.walker); add(R.sign);
    },
    function (R, p) {
      var x = 4 + clamp(p, 0, 1) * 84;
      R.walker.style.left = x + '%';
      R.walker.style.transform = 'rotate(' + Math.sin(p * 40) * 4 + 'deg)';
      R.rope.style.left = 'calc(' + x + '% + 16px)';
      R.clip.style.left = 'calc(' + x + '% + 16px)';
      R.armR.style.transform = 'rotate(-120deg)';
      R.sign.style.left = 'calc(' + x + '% + 52px)';
      R.sign.textContent = MSGS[Math.min(MSGS.length - 1, Math.floor(p * MSGS.length))];
      setPhase(p < 0.15 ? 'CLIPPED ON' : p < 0.9 ? 'SAYING HELLO' : 'PAGEHUGG');
    });

  /* ---------- hooks: re-mount on scene change, animate on scroll ----------- */
  function stageHook() {
    if (!global.fuseApp || !global.fuseApp.stage) { setTimeout(stageHook, 50); return; }
    var st = global.fuseApp.stage;
    var origApply = st.apply;
    st.apply = function (p) {
      origApply.call(this, p);
      if (active && this.config && this.config.sceneId === active.scene.id) active.scene.update(active.R, p);
    };
    var origSet = st.setConfig;
    if (typeof origSet === 'function') {
      st.setConfig = function (cfg) {
        var r = origSet.apply(this, arguments);
        var id = cfg && cfg.sceneId;
        if (SCENES[id]) mount(SCENES[id]); else if (active) teardown();
        return r;
      };
    }
    var cur = global.fuseApp.settings && global.fuseApp.settings.sceneId;
    if (SCENES[cur]) mount(SCENES[cur]);
  }

  stageHook();
  FUSE.pageHuggScenes = SCENES;
})(window);
