// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-9fbea977
/* =========================================================================
   mascot-core.js — shared by the desktop app and the web "Mascot studio"
   · the animated mascot art (chicken, owl) as inline SVG
   · the reminder bubble markup
   · config defaults + normalisation
   Works in the browser (window.MascotCore) and in Node (require).
   ========================================================================= */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MascotCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function num(v, d) { v = Number(v); return isFinite(v) ? v : d; }
  function str(v, max, d) { return (typeof v === 'string' ? v : (d || '')).slice(0, max); }

  var PALETTES = {
    school: { label: 'School red', cap: '#2b2f45', scarf: '#d93a45' },
    navy: { label: 'Navy', cap: '#1f2a52', scarf: '#ffb347' },
    forest: { label: 'Forest', cap: '#17352a', scarf: '#7cf5a5' },
    sunny: { label: 'Sunny', cap: '#3a2c14', scarf: '#ffd166' },
    berry: { label: 'Berry', cap: '#3a1d4a', scarf: '#ff8fab' }
  };

  var TEMPLATES = [
    { title: 'Drink some water', text: 'Quick sip. Your brain is 75% water, top it up.', every: 60 },
    { title: 'Stretch break', text: 'Stand up, roll your shoulders, look out of a window.', every: 90 },
    { title: '20-20-20 for your eyes', text: 'Look at something 20 feet away for 20 seconds.', every: 20 },
    { title: 'Homework time', text: 'Ten focused minutes beats an hour of scrolling.', every: 120 },
    { title: 'Pack your bag', text: 'Charger, notebook, water bottle. Tomorrow-you says thanks.', every: 240 }
  ];

  var DEFAULT_CONFIG = {
    mascot: { kind: 'chicken', name: 'Professor Cluck', size: 120, cap: '#2b2f45', scarf: '#d93a45', imageSrc: '' },
    behavior: {
      activeHours: { enabled: false, from: '08:00', to: '20:00' },
      bubbleSeconds: 25,
      launchAtLogin: false,
      corner: 'bottom-right'
    },
    reminders: [
      { id: 'r1', enabled: true, title: 'Drink some water', text: 'Quick sip. Your brain is 75% water, top it up.',
        everyMinutes: 60, firstDelayMinutes: 1, gif: '', image: '' }
    ]
  };

  function time(v, d) { return /^([01]\d|2[0-3]):[0-5]\d$/.test(v || '') ? v : d; }

  function normalizeConfig(raw) {
    raw = raw && typeof raw === 'object' ? raw : {};
    var m = raw.mascot || {};
    var b = raw.behavior || {};
    var ah = b.activeHours || {};
    var d = DEFAULT_CONFIG;
    var list = Array.isArray(raw.reminders) ? raw.reminders : d.reminders;
    var seen = {};
    var reminders = list.slice(0, 8).map(function (r, i) {
      r = r || {};
      var id = str(r.id, 24, 'r' + (i + 1)).replace(/[^a-zA-Z0-9_-]/g, '') || 'r' + (i + 1);
      while (seen[id]) id += 'x';
      seen[id] = 1;
      return {
        id: id,
        enabled: r.enabled !== false,
        title: str(r.title, 60, 'Reminder'),
        text: str(r.text, 240),
        everyMinutes: clamp(Math.round(num(r.everyMinutes, 60)), 1, 10080),
        firstDelayMinutes: clamp(num(r.firstDelayMinutes, 1), 0, 1440),
        gif: str(r.gif, 2000000),
        image: str(r.image, 2000000)
      };
    });
    return {
      mascot: {
        kind: ['chicken', 'owl', 'image'].indexOf(m.kind) >= 0 ? m.kind : 'chicken',
        name: str(m.name, 30, d.mascot.name),
        size: clamp(Math.round(num(m.size, 120)), 80, 200),
        cap: /^#[0-9a-fA-F]{6}$/.test(m.cap || '') ? m.cap : d.mascot.cap,
        scarf: /^#[0-9a-fA-F]{6}$/.test(m.scarf || '') ? m.scarf : d.mascot.scarf,
        imageSrc: str(m.imageSrc, 2000000)
      },
      behavior: {
        activeHours: { enabled: !!ah.enabled, from: time(ah.from, '08:00'), to: time(ah.to, '20:00') },
        bubbleSeconds: clamp(Math.round(num(b.bubbleSeconds, 25)), 0, 300),
        launchAtLogin: !!b.launchAtLogin,
        corner: ['bottom-right', 'bottom-left'].indexOf(b.corner) >= 0 ? b.corner : 'bottom-right'
      },
      reminders: reminders
    };
  }

  /* ---------- art ------------------------------------------------------- */

  function chicken() {
    return '' +
    '<svg class="m-svg" viewBox="0 0 130 140" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<defs>' +
        '<linearGradient id="mc-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#ece5d6"/></linearGradient>' +
        '<linearGradient id="mc-comb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6b6b"/><stop offset="1" stop-color="#d93a45"/></linearGradient>' +
      '</defs>' +
      '<ellipse class="m-shadow" cx="62" cy="133" rx="36" ry="6" fill="#000" opacity=".28"/>' +
      '<g class="m-legs" stroke="#f59e0b" stroke-width="5" stroke-linecap="round" fill="none">' +
        '<path d="M52 108v20M52 128l-8 2M52 128h9M52 128l6 3"/><path d="M72 108v20M72 128l-8 2M72 128h9M72 128l6 3"/>' +
      '</g>' +
      '<g class="m-body">' +
        '<g class="m-tail"><path d="M24 78Q6 62 10 40q12 8 18 22z" fill="#f3ecdc"/><path d="M26 86Q4 78 4 56q14 6 22 24z" fill="#ffffff"/><path d="M30 70Q16 50 24 32q10 10 12 28z" fill="#e9e1cf"/></g>' +
        '<ellipse cx="62" cy="84" rx="38" ry="33" fill="url(#mc-body)"/>' +
        '<path d="M34 96q28 24 58 0" fill="none" stroke="#e2d8c0" stroke-width="2" stroke-linecap="round" opacity=".7"/>' +
        '<g class="m-wing"><path d="M40 76q-14 14-4 32 16 8 30-4 8-14-4-30-10-4-22 2z" fill="#f4ecda" stroke="#dcd0b6" stroke-width="1.5"/>' +
          '<path d="M44 86q8 4 14 0M44 94q9 5 16 0" fill="none" stroke="#dcd0b6" stroke-width="1.6" stroke-linecap="round"/></g>' +
        '<g class="m-neck"><path d="M70 62q-7 9-6 18h20q3-9 0-18z" fill="#fff"/>' +
          '<g class="m-scarf"><path d="M58 64q16 10 38 0l2 10q-22 12-42 2z" fill="var(--scarf)"/><path d="M64 70q14 6 28 0" fill="none" stroke="rgba(255,255,255,.4)" stroke-width="2.4" stroke-dasharray="5 5"/>' +
          '<path class="m-scarf-tail" d="M62 74l-4 22 12-2 2-18z" fill="var(--scarf)"/><path d="M60 88l12-2" stroke="rgba(0,0,0,.22)" stroke-width="2"/></g></g>' +
        '<g class="m-head">' +
          '<circle cx="82" cy="40" r="23" fill="#fff"/>' +
                    '<path class="m-wattle" d="M96 52q4 10-2 14-6-2-4-14z" fill="#e24a55"/>' +
          '<g class="m-beak"><path class="m-beak-up" d="M99 38l14 5-14 4z" fill="#ffb02e"/><path class="m-beak-low" d="M99 47l12 2-12 4z" fill="#f59e0b"/></g>' +
          '<g class="m-eye"><ellipse cx="90" cy="35" rx="3.6" ry="4.4" fill="#1b1a24"/><circle cx="91.2" cy="33.4" r="1.3" fill="#fff"/></g>' +
          '<ellipse cx="86" cy="45" rx="5" ry="3.2" fill="#ffb3b3" opacity=".6"/>' +
          '<g class="m-cap" transform="translate(0 -8)">' +
            '<path d="M66 24q16 8 34 0v8q-17 8-34 0z" fill="var(--cap)"/>' +
            '<path d="M58 22L84 10l28 12-28 13z" fill="var(--cap)"/><path d="M58 22L84 10l28 12" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1.6"/>' +
            '<circle cx="84" cy="22" r="2.4" fill="#ffd166"/>' +
            '<path class="m-tassel" d="M84 22Q104 22 106 34" fill="none" stroke="#ffd166" stroke-width="2"/><circle class="m-tassel" cx="106" cy="36" r="3.2" fill="#ffd166"/>' +
          '</g>' +
          '<g class="m-comb" fill="url(#mc-comb)"><circle cx="92" cy="25" r="4.6"/><circle cx="98" cy="29" r="4.2"/><circle cx="87" cy="23" r="4"/></g>' +
        '</g>' +
      '</g>' +
    '</svg>';
  }

  function owl() {
    return '' +
    '<svg class="m-svg" viewBox="0 0 130 140" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<defs><linearGradient id="mo-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b98a5b"/><stop offset="1" stop-color="#8a5f3a"/></linearGradient></defs>' +
      '<ellipse class="m-shadow" cx="65" cy="133" rx="36" ry="6" fill="#000" opacity=".28"/>' +
      '<g class="m-legs" stroke="#f59e0b" stroke-width="5" stroke-linecap="round" fill="none"><path d="M52 112v14M52 126l-7 3M52 126h8M52 126l5 4"/><path d="M78 112v14M78 126l-7 3M78 126h8M78 126l5 4"/></g>' +
      '<g class="m-body">' +
        '<path d="M26 74Q20 30 44 22l8 12h26l8-12q24 8 18 52 0 38-39 38T26 74z" fill="url(#mo-body)"/>' +
        '<ellipse cx="65" cy="88" rx="26" ry="28" fill="#f2e2c8"/>' +
        '<g fill="none" stroke="#c9a672" stroke-width="2" stroke-linecap="round"><path d="M52 78q4 4 8 0M66 78q4 4 8 0M54 92q5 4 10 0M68 92q5 4 10 0M60 106q5 4 10 0"/></g>' +
        '<g class="m-wing"><path d="M28 70q-12 20 4 40 14 2 18-14 0-16-8-28z" fill="#9b6c43"/><path d="M98 70q12 20-4 40-14 2-18-14 0-16 8-28z" fill="#9b6c43"/></g>' +
        '<g class="m-scarf"><path d="M42 66q23 14 46 0l2 11q-25 14-50 0z" fill="var(--scarf)"/><path class="m-scarf-tail" d="M80 74l6 24 11-4-5-22z" fill="var(--scarf)"/></g>' +
        '<g class="m-head">' +
          '<circle cx="48" cy="46" r="17" fill="#fff"/><circle cx="82" cy="46" r="17" fill="#fff"/>' +
          '<g class="m-eye"><circle cx="48" cy="46" r="9" fill="#1b1a24"/><circle cx="82" cy="46" r="9" fill="#1b1a24"/><circle cx="51" cy="43" r="3" fill="#fff"/><circle cx="85" cy="43" r="3" fill="#fff"/></g>' +
          '<g class="m-beak"><path class="m-beak-up" d="M58 52l7 12 7-12z" fill="#ffb02e"/></g>' +
          '<g class="m-cap">' +
            '<path d="M40 24q25 8 50 0v6q-25 10-50 0z" fill="var(--cap)"/><path d="M30 22L65 8l35 14-35 14z" fill="var(--cap)"/><path d="M30 22L65 8l35 14" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1.6"/>' +
            '<circle cx="65" cy="22" r="2.4" fill="#ffd166"/><path class="m-tassel" d="M65 22Q96 20 98 34" fill="none" stroke="#ffd166" stroke-width="2"/><circle class="m-tassel" cx="98" cy="37" r="3.2" fill="#ffd166"/>' +
          '</g>' +
        '</g>' +
      '</g>' +
    '</svg>';
  }

  function art(m) {
    m = m || DEFAULT_CONFIG.mascot;
    var vars = '--cap:' + esc(m.cap) + ';--scarf:' + esc(m.scarf);
    var inner;
    if (m.kind === 'image' && m.imageSrc) inner = '<img class="m-img" src="' + esc(m.imageSrc) + '" alt="" draggable="false" />';
    else inner = m.kind === 'owl' ? owl() : chicken();
    return '<div class="m-art" data-kind="' + esc(m.kind) + '" style="' + vars + '">' + inner + '</div>';
  }

  /* ---------- bubble ---------------------------------------------------- */

  function bubbleHTML(r) {
    var media = r.gif ? '<div class="mb-media"><img src="' + esc(r.gif) + '" alt="" draggable="false" /></div>' : '';
    var thumb = r.image ? '<img class="mb-thumb" src="' + esc(r.image) + '" alt="" draggable="false" />' : '';
    return '' +
      '<div class="mb-head">' + thumb +
        '<div class="mb-titles"><strong class="mb-title">' + esc(r.title) + '</strong>' +
        (r.text ? '<span class="mb-text">' + esc(r.text) + '</span>' : '') + '</div></div>' +
      media +
      '<div class="mb-actions"><button type="button" class="mb-btn mb-btn--ghost" data-act="snooze">Snooze 10 min</button>' +
      '<button type="button" class="mb-btn mb-btn--hot" data-act="ok">Got it</button></div>';
  }

  return {
    art: art,
    bubbleHTML: bubbleHTML,
    normalizeConfig: normalizeConfig,
    DEFAULT_CONFIG: DEFAULT_CONFIG,
    PALETTES: PALETTES,
    TEMPLATES: TEMPLATES,
    esc: esc
  };
});
