// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-28c7216f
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
    '.fuse-story__cap.is-swap{opacity:0;transform:translateX(-50%) translateY(6px)}',
    '.fuse-story__banner{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:#fff3d8;opacity:0;transform:scale(.96);transition:opacity .8s ease .3s,transform .8s ease .3s;text-shadow:0 2px 18px rgba(0,0,0,.65),0 0 2px rgba(0,0,0,.8)}',
    '.fuse-story__banner.is-on{opacity:1;transform:none}',
    '.fuse-story__banner strong{font-size:clamp(22px,4.2vw,40px);letter-spacing:.02em}.fuse-story__banner span{font-size:clamp(12px,1.8vw,16px);opacity:.9;margin-top:4px}'
  ].join('');

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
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

    var el = doc.createElement('div');
    el.className = 'fuse-story fuse-story--' + position + (opts.theme === 'light' ? ' fuse-story--light' : '');
    el.setAttribute('role', 'img'); el.setAttribute('aria-label', (tpl.label || id) + ': a short story told as you scroll');
    el.style.height = height + 'px';
    if (opts.z) el.style.zIndex = opts.z;
    var cv = doc.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); el.appendChild(cv);
    var cap = null, banner = null;
    if (opts.captions !== false) { cap = doc.createElement('div'); cap.className = 'fuse-story__cap'; el.appendChild(cap); }
    if (opts.banner !== false && (finale.word || finale.note)) {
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

    var r = FUSE.Story.create(cv, id), target = 0, last = -1, capText = '', celebrate = false, cStart = 0, dead = false, raf = 0;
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
      r.render(p, now, { celebrate: celebrate, celebrateT: celebrate ? (now - cStart) / 1000 : 0 });
      /* adaptive quality: if frames get heavy, drop to 1x pixel density */
      tAcc += global.performance.now() - t0; frames++;
      if (frames === 40) { if (tAcc / frames > 13 && r.maxDpr !== 1) { r.maxDpr = 1; } frames = 0; tAcc = 0; }
      if (cap) {
        var c = r.caption(p);
        if (c !== capText) { capText = c; cap.classList.add('is-swap'); global.setTimeout(function () { cap.textContent = c; cap.classList.remove('is-swap'); }, 160); }
      }
    }
    raf = global.requestAnimationFrame(loop);

    return {
      el: el, story: id,
      setProgress: function (p) { target = clamp(+p || 0, 0, 1); },
      destroy: function () {
        dead = true; global.cancelAnimationFrame(raf);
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
    for (k in ds) if (k !== 'auto') { var v = ds[k]; o[k] = v === 'true' ? true : v === 'false' ? false : v; }
    if (o.height) o.height = +o.height;
    var go = function () { api.auto = mount(o); };
    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', go); else go();
  }
})(window);
