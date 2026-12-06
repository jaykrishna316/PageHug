// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-a810334e
/* =========================================================================
   Fuse embed — one script tag turns a page into a Fuse page.
   <script src="https://YOUR-HOST/fuse/js/embed.js"
           data-scene="jr-food"
           data-config='{"journey":{"store":"Acme"}}'
           data-products='[{"src":"https://…/shoe.jpg","label":"Shoe"}]'
           async></script>
   Everything draws inside a transparent, click-through iframe laid over the page,
   so Fuse's styles can never touch yours and yours can never touch Fuse.
   Options (data-*): scene, config (JSON), products (JSON, max 6), hud ("false" hides the
   progress bar), reserve ("false" skips the end spacer), z-index, finale-text.
   ========================================================================= */
(function () {
  'use strict';
  var me = document.currentScript || (function () { var s = document.getElementsByTagName('script'); return s[s.length - 1]; })();
  if (!me || window.__fuseEmbed) return;
  window.__fuseEmbed = true;

  var base = new URL('../embed.html', me.src).href;
  function json(attr) { try { return JSON.parse(me.getAttribute(attr) || 'null'); } catch (e) { console.warn('[fuse] bad ' + attr); return null; } }
  var opts = {
    scene: me.getAttribute('data-scene') || 'rocket',
    config: json('data-config'),
    products: json('data-products'),
    hud: me.getAttribute('data-hud') !== 'false',
    reserve: me.getAttribute('data-reserve') !== 'false',
    finaleText: me.getAttribute('data-finale-text') || ''
  };
  var z = parseInt(me.getAttribute('data-z-index') || '2147483000', 10);

  var frame = document.createElement('iframe');
  frame.src = base;
  frame.title = 'Fuse';
  frame.setAttribute('aria-hidden', 'true');
  frame.setAttribute('tabindex', '-1');
  frame.setAttribute('allowtransparency', 'true');
  frame.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;background:transparent;pointer-events:none;z-index:' + z + ';color-scheme:normal;';
  var spacer = null, ready = false, queued = 0;

  function send(msg) { if (frame.contentWindow) frame.contentWindow.postMessage(Object.assign({ fuse: true }, msg), '*'); }
  function progress() {
    var d = document.documentElement;
    var max = Math.max(1, Math.max(d.scrollHeight, document.body ? document.body.scrollHeight : 0) - window.innerHeight);
    return Math.min(1, Math.max(0, (window.scrollY || d.scrollTop || 0) / max));
  }
  function push() { queued = 0; if (ready) send({ type: 'progress', p: progress() }); }
  function schedule() { if (!queued) queued = requestAnimationFrame(push); }

  window.addEventListener('message', function (e) {
    var m = e.data;
    if (!m || m.fuse !== true || e.source !== frame.contentWindow) return;
    if (m.type === 'loaded') { send(Object.assign({ type: 'init' }, opts)); }
    else if (m.type === 'ready') {
      ready = true;
      if (opts.reserve && m.reserve && !spacer) {
        spacer = document.createElement('div');
        spacer.setAttribute('aria-hidden', 'true');
        spacer.style.cssText = 'height:' + m.reserve + 'px;pointer-events:none;';
        document.body.appendChild(spacer);
      }
      push();
    } else if (m.type === 'finale') {
      frame.style.pointerEvents = m.on ? 'auto' : 'none';
    } else if (m.type === 'top') {
      frame.style.pointerEvents = 'none';
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' in document.documentElement.style ? 'instant' : 'auto' });
    }
  });
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);

  function mount() { document.body.appendChild(frame); }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);

  window.Fuse = {
    setScene: function (scene, config) { opts.scene = scene; opts.config = config || null; if (ready) send(Object.assign({ type: 'init' }, opts)); },
    setProducts: function (list) { opts.products = list; if (ready) send(Object.assign({ type: 'init' }, opts)); },
    destroy: function () { frame.remove(); if (spacer) spacer.remove(); window.__fuseEmbed = false; }
  };
})();
