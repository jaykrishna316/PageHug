// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-dcbc18f5
/* =========================================================================
   mascot.js — the desktop renderer: draws the mascot, shows reminder
   bubbles, handles click-through and dragging.
   `window.mascot` comes from preload.js.
   ========================================================================= */
(function () {
  'use strict';

  var api = window.mascot;
  var core = window.MascotCore;
  var app = document.getElementById('app');
  var mascotEl = document.getElementById('mascot');
  var artEl = document.getElementById('mascotArt');
  var bubbleEl = document.getElementById('bubble');

  var cfg = null;
  var current = null;      // { id, timer }
  var talkTimer = 0;

  function render(c) {
    cfg = c;
    app.setAttribute('data-corner', c.behavior.corner);
    app.style.setProperty('--msize', c.mascot.size + 'px');
    mascotEl.style.width = c.mascot.size + 'px';
    artEl.innerHTML = core.art(c.mascot);
  }

  function setState(s) { mascotEl.setAttribute('data-state', s); }

  /* ---------- bubble ---------- */

  function show(payload) {
    var r = payload.reminder;
    clearTimeout(current && current.timer);
    bubbleEl.hidden = false;
    bubbleEl.classList.remove('is-leaving');
    bubbleEl.innerHTML = core.bubbleHTML(r);
    /* restart the pop-in animation */
    bubbleEl.style.animation = 'none';
    void bubbleEl.offsetWidth;
    bubbleEl.style.animation = '';
    current = { id: r.id, timer: 0 };
    setState('talk');
    clearTimeout(talkTimer);
    talkTimer = setTimeout(function () { if (current) setState('idle'); }, 3200);
    var secs = payload.seconds;
    if (secs > 0) current.timer = setTimeout(function () { close('timeout'); }, secs * 1000);
  }

  function close(action) {
    if (!current) return;
    var id = current.id;
    clearTimeout(current.timer);
    current = null;
    clearTimeout(talkTimer);
    setState(action === 'ok' ? 'hop' : 'idle');
    setTimeout(function () { if (!current) setState('idle'); }, 900);
    bubbleEl.classList.add('is-leaving');
    setTimeout(function () {
      if (!current) { bubbleEl.hidden = true; bubbleEl.innerHTML = ''; }
    }, 230);
    api.bubbleClosed({ id: id, action: action });
  }

  bubbleEl.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-act]');
    if (!btn) return;
    close(btn.getAttribute('data-act') === 'snooze' ? 'snooze' : 'ok');
  });

  /* ---------- hover controls ---------- */

  document.getElementById('ctl').addEventListener('click', function (e) {
    var b = e.target.closest('[data-ctl]');
    if (!b) return;
    e.stopPropagation();
    var k = b.getAttribute('data-ctl');
    if (k === 'hide') api.hide();
    else if (k === 'snooze') api.snooze(3600000);
    else api.remindNow();
  });

  /* ---------- click-through: only the mascot and bubble catch the mouse ---------- */

  var overHit = false;
  var dragging = false;
  function hitTest(e) {
    var t = e.target;
    return !!(t && t.closest && (t.closest('.mascot') || t.closest('.bubble:not([hidden])')));
  }
  document.addEventListener('mousemove', function (e) {
    if (dragging) return;
    var over = hitTest(e);
    if (over !== overHit) {
      overHit = over;
      api.setIgnore(!over);
    }
  });
  document.addEventListener('mouseleave', function () {
    if (!dragging && overHit) { overHit = false; api.setIgnore(true); }
  });

  /* ---------- drag the mascot around the desktop ---------- */

  var drag = null;
  artEl.addEventListener('mousedown', function (e) {
    if (e.button !== 0) return;
    var pos = api.getPos();
    drag = { sx: e.screenX, sy: e.screenY, x: pos[0], y: pos[1], moved: false };
    dragging = true;
    mascotEl.classList.add('is-dragging');
    e.preventDefault();
  });
  window.addEventListener('mousemove', function (e) {
    if (!drag) return;
    var dx = e.screenX - drag.sx, dy = e.screenY - drag.sy;
    if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 4) return;
    drag.moved = true;
    api.moveTo(drag.x + dx, drag.y + dy);
  });
  window.addEventListener('mouseup', function () {
    if (!drag) return;
    var moved = drag.moved;
    drag = null;
    dragging = false;
    mascotEl.classList.remove('is-dragging');
    if (moved) api.dragEnd();
    else if (!current) { setState('hop'); setTimeout(function () { setState('idle'); }, 850); }
  });

  /* ---------- a bit of life: an occasional peck ---------- */

  setInterval(function () {
    if (current || dragging || !cfg) return;
    setState('peck');
    setTimeout(function () { if (!current) setState('idle'); }, 800);
  }, 9000);

  api.onConfig(render);
  api.onReminder(show);
  api.ready();
})();
