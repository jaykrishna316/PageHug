// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-793ab8f4
/* =========================================================================
   story-host.js — put a story strip on ANY website. No Fuse page required.

   An exported bundle (tools/fuse.js export <id>) already contains this file, the
   engine and the story, so one <script> tag is all a site needs:

     <script src="narakasura.fuse.js" data-position="bottom" data-height="170" defer></script>

   or, from your own code:

     FuseStory.mount({ story: 'narakasura', position: 'bottom', height: 170 });

   Options (data-* attributes use the same names, kebab-case):
     story      id of the story to play (default: the first one in the bundle)
     position   'bottom' | 'top' | 'inline'  (fixed strip, or inside `target`)
     target     CSS selector / element to mount into when position is 'inline'
     height     strip height in px (default 170; 130 on phones)
     scroll     'page' | 'section' | 'horizontal' | 'manual'
                page        story follows how far the page has scrolled (default)
                section     story plays while `section` passes through the viewport
                horizontal  story follows scrollLeft of `scroller` (or the page)
                manual      you call the returned handle.setProgress(0..1)
     section    CSS selector for scroll:'section'
     scroller   CSS selector for scroll:'horizontal' (a scrolling element)
     captions   show the beat caption above the strip (default true)
     banner     show the finale words when the story ends (default true)
     reserve    add bottom/top padding to <body> so the strip never covers content (default true)
     z          z-index of the strip (default 2147483000)
     theme      'dark' | 'light' caption pill (default 'dark')
     bg         'scene' | 'clear' | 'glass' | 'dark' | 'light'  how the strip sits on the page
                clear = transparent sky, the page shows through and only the ground and scene
                objects are solid; glass = frosted half-see-through; default is the story's own
     opacity    0.2 .. 1  fade the whole strip (default 1)
     brand      { name, color, accent, tagline, cta:{label,url}, products:[{name,emoji,price,img,color}] }
                (data attributes: data-brand-name, data-brand-color, data-brand-tagline,
                 data-brand-cta, data-brand-url, data-brand-products='[…json…]')
     takeover   false turns the full-page ending off (default true)
     controls   true shows a small tuner (background, height, opacity, brand) over the strip
   Returns a handle: { setProgress(p), destroy(), el, story }
   ========================================================================= */
(function (global) {
  'use strict';
  var FUSE = global.FUSE = global.FUSE || {};
  var doc = global.document;
  var CSS_ID = 'fuse-story-css';
  var CSS = [
    '.fuse-story{position:fixed;left:0;right:0;z-index:2147483000;pointer-events:none;overflow:visible;font:14px/1.3 system-ui,-apple-system,"Segoe UI",sans-serif}',
    '.fuse-story--bottom{bottom:0}.fuse-story--top{top:0}',
    '.fuse-story--inline{position:relative;left:auto;right:auto;z-index:auto;width:100%}',
    '.fuse-story canvas{display:block;width:100%;height:100%}',
    '.fuse-story__cap{position:absolute;left:50%;transform:translateX(-50%);max-width:min(92%,640px);padding:7px 14px;border-radius:999px;background:rgba(14,12,22,.78);color:#fff3d8;font-weight:600;letter-spacing:.01em;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transition:opacity .35s,transform .35s;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);box-shadow:0 4px 18px rgba(0,0,0,.35)}',
    '.fuse-story--bottom .fuse-story__cap,.fuse-story--inline .fuse-story__cap{top:-44px}.fuse-story--top .fuse-story__cap{bottom:-44px}',
    '.fuse-story--light .fuse-story__cap{background:rgba(255,255,255,.88);color:#241a30}',
    '.fuse-story.is-take .fuse-story__cap{opacity:0!important}',
    '.fuse-story__cap.is-swap{opacity:0;transform:translateX(-50%) translateY(6px)}',
    '.fuse-story__banner{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:#fff3d8;opacity:0;transform:scale(.96);transition:opacity .8s ease .3s,transform .8s ease .3s;text-shadow:0 2px 18px rgba(0,0,0,.65),0 0 2px rgba(0,0,0,.8)}',
    '.fuse-story__banner.is-on{opacity:1;transform:none}',
    '.fuse-tune{position:fixed;right:12px;z-index:2147483300;font:13px/1.3 system-ui,-apple-system,"Segoe UI",sans-serif;color:#f3eefc;pointer-events:auto}',
    '.fuse-tune__btn{width:38px;height:38px;border-radius:50%;border:0;background:rgba(14,10,24,.86);color:#fff;font-size:18px;cursor:pointer;box-shadow:0 4px 18px rgba(0,0,0,.4)}',
    '.fuse-tune__box{position:absolute;right:0;width:262px;padding:12px 14px 14px;border-radius:14px;background:rgba(14,10,24,.92);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);box-shadow:0 14px 44px rgba(0,0,0,.5);display:none}',
    '.fuse-tune.is-open .fuse-tune__box{display:block}',
    '.fuse-tune--bottom .fuse-tune__box{bottom:46px}.fuse-tune--top .fuse-tune__box{top:46px}',
    '.fuse-tune h4{margin:0 0 8px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;opacity:.7}',
    '.fuse-tune label{display:block;margin:9px 0 3px;font-size:12px;opacity:.85}',
    '.fuse-tune input[type=range]{width:100%}.fuse-tune input[type=text]{width:100%;box-sizing:border-box;padding:6px 8px;border-radius:8px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08);color:#fff}',
    '.fuse-tune input[type=color]{width:100%;height:30px;border:0;padding:0;background:none}',
    '.fuse-tune__chips{display:flex;flex-wrap:wrap;gap:5px}.fuse-tune__chip{padding:5px 10px;border-radius:999px;border:1px solid rgba(255,255,255,.25);background:transparent;color:#fff;font-size:12px;cursor:pointer}',
    '.fuse-tune__chip.is-on{background:#fff;color:#1b1226;border-color:#fff}',
    '.fuse-tune__go{margin-top:12px;width:100%;padding:8px;border-radius:10px;border:0;background:#e5443a;color:#fff;font-weight:700;cursor:pointer}',
    '.fuse-story__banner strong{font-size:clamp(22px,4.2vw,40px);letter-spacing:.02em}.fuse-story__banner span{font-size:clamp(12px,1.8vw,16px);opacity:.9;margin-top:4px}'
  ].join('');

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mergeBrand(a, b) {
    var o = { name: 'Your Brand Here', color: '#e5443a', accent: '#ffffff', tagline: '', cta: { label: 'Shop now', url: '#' }, products: [] }, k;
    [a, b].forEach(function (s) {
      if (!s || typeof s !== 'object') return;
      for (k in s) { if (s[k] == null || s[k] === '') continue; if (k === 'cta' && typeof s[k] === 'object') o.cta = { label: s[k].label || o.cta.label, url: s[k].url || o.cta.url }; else o[k] = s[k]; }
    });
    return o;
  }
  function toEl(x) { return typeof x === 'string' ? doc.querySelector(x) : x; }

  function mount(opts) {
    opts = opts || {};
    var ids = Object.keys(FUSE.Story ? FUSE.Story.templates : {});
    var id = opts.story || ids[0];
    if (!id || !FUSE.Story.get(id)) { if (global.console) console.warn('[FuseStory] unknown story "' + id + '". Available: ' + ids.join(', ')); return null; }
    if (!doc.getElementById(CSS_ID)) { var st = doc.createElement('style'); st.id = CSS_ID; st.textContent = CSS; (doc.head || doc.documentElement).appendChild(st); }

    var position = opts.position || 'bottom', phone = global.matchMedia && global.matchMedia('(max-width: 640px)').matches;
    var height = +opts.height || (phone ? 130 : 170);
    var scrollMode = opts.scroll || 'page';
    var spec = (FUSE.StoryKit && FUSE.StoryKit.specs && FUSE.StoryKit.specs[id]) || (FUSE.Career && FUSE.Career.specs && FUSE.Career.specs[id]) || null;
    var tpl = FUSE.Story.get(id), finale = (spec && spec.finale) || (tpl.finale) || { at: 0.965, word: '', note: '' };
    var finaleAt = finale.at || 0.965;
    var brand = mergeBrand(spec && spec.brand, opts.brand);
    FUSE.Brand = brand;
    var tkSpec = spec && spec.takeover && spec.takeover.style !== 'none' && opts.takeover !== false ? spec.takeover : null;
    var tkAt = tkSpec ? (tkSpec.at || finaleAt) : 1.1, tkInst = null, tkDismissed = false;
    var bgMode = opts.bg || null;

    var el = doc.createElement('div');
    el.className = 'fuse-story fuse-story--' + position + (opts.theme === 'light' ? ' fuse-story--light' : '');
    el.setAttribute('role', 'img'); el.setAttribute('aria-label', (tpl.label || id) + ': a short story told as you scroll');
    el.style.height = height + 'px';
    if (opts.z) el.style.zIndex = opts.z;
    if (opts.opacity != null && +opts.opacity < 1) el.style.opacity = clamp(+opts.opacity, 0.2, 1);
    var cv = doc.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); el.appendChild(cv);
    var cap = null, banner = null;
    if (opts.captions !== false) { cap = doc.createElement('div'); cap.className = 'fuse-story__cap'; el.appendChild(cap); }
    if (opts.banner !== false && !tkSpec && (finale.word || finale.note)) {
      banner = doc.createElement('div'); banner.className = 'fuse-story__banner';
      banner.innerHTML = (finale.word ? '<strong>' + esc(finale.word) + '</strong>' : '') + (finale.note ? '<span>' + esc(finale.note) + '</span>' : '');
      el.appendChild(banner);
    }
    var host = doc.body, reservedBy = null;
    if (position === 'inline') { host = toEl(opts.target) || doc.body; host.appendChild(el); }
    else {
      doc.body.appendChild(el);
      if (opts.reserve !== false) {
        reservedBy = position === 'top' ? 'paddingTop' : 'paddingBottom';
        var cur = parseFloat(global.getComputedStyle(doc.body)[reservedBy]) || 0;
        doc.body.style[reservedBy] = (cur + height + 8) + 'px';
      }
    }

    var r = FUSE.Story.create(cv, id); if (bgMode) r.bg = bgMode;
    var target = 0, last = -1, capText = '', celebrate = false, cStart = 0, dead = false, raf = 0;
    var section = toEl(opts.section), scroller = toEl(opts.scroller);

    function progress() {
      if (scrollMode === 'manual') return target;
      if (scrollMode === 'section' && section) {
        var rc = section.getBoundingClientRect(), vh = global.innerHeight || 1;
        return clamp(rc.height > vh * 1.3 ? -rc.top / (rc.height - vh) : (vh - rc.top) / (vh + rc.height), 0, 1);
      }
      if (scrollMode === 'horizontal') {
        var s = scroller || doc.scrollingElement || doc.documentElement, max = s.scrollWidth - s.clientWidth;
        return max > 0 ? clamp(s.scrollLeft / max, 0, 1) : 0;
      }
      var se = doc.scrollingElement || doc.documentElement, mx = se.scrollHeight - (global.innerHeight || se.clientHeight);
      return mx > 0 ? clamp((global.pageYOffset || se.scrollTop) / mx, 0, 1) : 0;
    }

    var frames = 0, slow = 0, tAcc = 0;
    function loop(now) {
      if (dead) return;
      raf = global.requestAnimationFrame(loop);
      if (doc.hidden) return;
      var p = progress();
      if (p >= finaleAt && !celebrate) { celebrate = true; cStart = now; if (banner) banner.classList.add('is-on'); }
      else if (p < finaleAt - 0.01 && celebrate) { celebrate = false; if (banner) banner.classList.remove('is-on'); }
      var t0 = global.performance.now();
      if (tkSpec) {
        if (p >= tkAt && !tkInst && !tkDismissed) startTakeover();
        else if (p < tkAt - 0.012 && (tkInst || tkDismissed)) { if (tkInst) tkInst.stop(); tkInst = null; tkDismissed = false; }
        else if (tkInst && tkInst.dismissed) { tkInst = null; tkDismissed = true; }
      }
      el.classList.toggle('is-take', !!tkInst);
      r.render(p, now, { celebrate: celebrate, celebrateT: celebrate ? (now - cStart) / 1000 : 0 });
      /* adaptive quality: if frames get heavy, drop to 1x pixel density */
      tAcc += global.performance.now() - t0; frames++;
      if (frames === 40) { if (tAcc / frames > 13 && r.maxDpr !== 1) { r.maxDpr = 1; } frames = 0; tAcc = 0; }
      if (cap) {
        var c = r.caption(p);
        if (c !== capText) { capText = c; cap.classList.add('is-swap'); global.setTimeout(function () { cap.textContent = c; cap.classList.remove('is-swap'); }, 160); }
      }
    }
    function startTakeover() {
      if (!FUSE.Takeover) return;
      var rc = el.getBoundingClientRect(), K = FUSE.StoryKit, lp = tkSpec.anchor && K && K.lastPos ? K.lastPos[id + ':' + tkSpec.anchor] : null;
      tkInst = FUSE.Takeover.start(tkSpec, { brand: brand, stripRect: { left: rc.left, top: rc.top, width: rc.width, height: rc.height }, anchor: lp ? { x: lp.x, y: lp.y, k: lp.k } : null, getRect: function () { return el.getBoundingClientRect(); }, z: opts.z ? opts.z - 5 : null });
    }
    raf = global.requestAnimationFrame(loop);

    /* optional tuner panel */
    var tune = null;
    if (opts.controls) tune = buildTuner();
    function buildTuner() {
      var box = doc.createElement('div'); box.className = 'fuse-tune fuse-tune--' + (position === 'top' ? 'top' : 'bottom');
      box.style[position === 'top' ? 'top' : 'bottom'] = (position === 'inline' ? 8 : height + 12) + 'px';
      var store = {}; try { store = JSON.parse(global.localStorage.getItem('fuse-tuner') || '{}'); } catch (e) { store = {}; }
      var modes = ['scene', 'clear', 'glass', 'dark', 'light'];
      box.innerHTML = '<button class="fuse-tune__btn" type="button" aria-label="Customize">⚙</button><div class="fuse-tune__box"><h4>Background</h4><div class="fuse-tune__chips">' +
        modes.map(function (m) { return '<button type="button" class="fuse-tune__chip" data-m="' + m + '">' + m + '</button>'; }).join('') + '</div>' +
        '<label>Height <span data-v="h"></span></label><input type="range" data-k="h" min="90" max="320" step="2">' +
        '<label>Strip opacity <span data-v="o"></span></label><input type="range" data-k="o" min="20" max="100" step="1">' +
        '<label>Brand name</label><input type="text" data-k="n" maxlength="28">' +
        '<label>Brand colour</label><input type="color" data-k="c">' +
        '<button type="button" class="fuse-tune__go">Replay the ending</button></div>';
      doc.body.appendChild(box);
      var q = function (s) { return box.querySelector(s); }, chips = box.querySelectorAll('.fuse-tune__chip');
      function save() { try { global.localStorage.setItem('fuse-tuner', JSON.stringify(store)); } catch (e) { } }
      function setBg(m) { bgMode = m; r.bg = m; for (var i = 0; i < chips.length; i++) chips[i].classList.toggle('is-on', chips[i].getAttribute('data-m') === m); store.bg = m; save(); }
      function setH(v) { var old = height; height = +v; el.style.height = height + 'px'; if (reservedBy) { var cur = parseFloat(doc.body.style[reservedBy]) || 0; doc.body.style[reservedBy] = (cur - old + height) + 'px'; } if (position !== 'inline') box.style[position === 'top' ? 'top' : 'bottom'] = (height + 12) + 'px'; q('[data-v=h]').textContent = height + 'px'; store.h = height; save(); }
      function setO(v) { el.style.opacity = (v / 100); q('[data-v=o]').textContent = v + '%'; store.o = +v; save(); }
      var sel = bgMode || (spec && spec.background) || 'scene'; setBg(sel);
      q('[data-k=h]').value = height; q('[data-v=h]').textContent = height + 'px';
      q('[data-k=o]').value = Math.round((el.style.opacity ? +el.style.opacity : 1) * 100); q('[data-v=o]').textContent = q('[data-k=o]').value + '%';
      q('[data-k=n]').value = brand.name; q('[data-k=c]').value = brand.color;
      box.querySelector('.fuse-tune__btn').addEventListener('click', function () { box.classList.toggle('is-open'); });
      for (var i = 0; i < chips.length; i++) chips[i].addEventListener('click', function () { setBg(this.getAttribute('data-m')); });
      q('[data-k=h]').addEventListener('input', function () { setH(this.value); });
      q('[data-k=o]').addEventListener('input', function () { setO(this.value); });
      q('[data-k=n]').addEventListener('input', function () { brand.name = this.value || 'Your Brand Here'; });
      q('[data-k=c]').addEventListener('input', function () { brand.color = this.value; });
      q('.fuse-tune__go').addEventListener('click', function () { if (tkInst) tkInst.stop(); tkInst = null; tkDismissed = false; if (tkSpec && progress() >= tkAt) startTakeover(); });
      return box;
    }

    return {
      el: el, story: id,
      setProgress: function (p) { target = clamp(+p || 0, 0, 1); },
      setBackground: function (m) { bgMode = m || null; r.bg = bgMode; },
      setBrand: function (b) { var nb = mergeBrand(brand, b); for (var k in nb) brand[k] = nb[k]; },
      replay: function () { if (tkInst) tkInst.stop(); tkInst = null; tkDismissed = false; if (tkSpec) startTakeover(); },
      destroy: function () {
        dead = true; global.cancelAnimationFrame(raf); if (tkInst) tkInst.stop(); if (tune && tune.parentNode) tune.parentNode.removeChild(tune);
        if (el.parentNode) el.parentNode.removeChild(el);
        if (reservedBy) doc.body.style[reservedBy] = '';
      }
    };
  }

  var api = global.FuseStory = { version: '1', mount: mount, stories: function () { return Object.keys(FUSE.Story.templates); } };

  /* auto-mount from the <script> tag's data-attributes */
  var tag = doc && doc.currentScript;
  if (tag && tag.getAttribute('data-auto') !== 'false') {
    var ds = tag.dataset || {}, o = {}, k;
    for (k in ds) if (k !== 'auto' && k.indexOf('brand') !== 0) { var v = ds[k]; o[k] = v === 'true' ? true : v === 'false' ? false : v; }
    var bd = {};
    if (ds.brandName) bd.name = ds.brandName; if (ds.brandColor) bd.color = ds.brandColor; if (ds.brandTagline) bd.tagline = ds.brandTagline; if (ds.brandAccent) bd.accent = ds.brandAccent;
    if (ds.brandCta || ds.brandUrl) bd.cta = { label: ds.brandCta, url: ds.brandUrl };
    if (ds.brandProducts) { try { bd.products = JSON.parse(ds.brandProducts); } catch (e) { if (global.console) console.warn('[FuseStory] data-brand-products must be JSON'); } }
    if (Object.keys(bd).length) o.brand = bd;
    if (o.opacity) o.opacity = +o.opacity;
    if (o.height) o.height = +o.height;
    var go = function () { api.auto = mount(o); };
    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', go); else go();
  }
})(window);
