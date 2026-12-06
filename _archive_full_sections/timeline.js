// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-5af02e3d
/* =========================================================================
   timeline.js — "chapters" timeline: 3 or 4 sections, each with
   a text block, a prop image (cut-out) and a background image that is
   confined to a small window inside that chapter only.
   ========================================================================= */
(function (global) {
  'use strict';

  var S = global.FUSE.Story;
  var esc = S.esc;
  var store = S.store('fuse.timeline.v1');

  var PRESET_FALLBACK = {
    hospital: { label: 'Hospital', glyph: '🏥', a: '#c9f2e6', b: '#5fb9a6' },
    school:   { label: 'School',   glyph: '🏫', a: '#ffe7a3', b: '#f0a83c' },
    campus:   { label: 'College',  glyph: '🎓', a: '#d6ccff', b: '#7a5cff' },
    office:   { label: 'Office',   glyph: '🏢', a: '#cfe6ff', b: '#3d7be0' },
    park:     { label: 'Park',     glyph: '🌳', a: '#d5f7c6', b: '#4caf50' },
    home:     { label: 'Home',     glyph: '🏠', a: '#ffd9c2', b: '#ff8a5c' },
    beach:    { label: 'Beach',    glyph: '🏖️', a: '#bff1ff', b: '#3ab5e0' },
    stage:    { label: 'Stage',    glyph: '🎤', a: '#f3c6ff', b: '#a54ddb' }
  };

  var PROP_GLYPH = { baby: '👶', kid: '🧒', student: '🧑‍🎓', worker: '👨‍💼', dog: '🐕', puppy: '🐶', woman: '👩', man: '🧔', founder: '🧑‍💻' };

  var PRESETS = {
    life: {
      name: 'Life in four chapters',
      count: 4,
      chapters: [
        { label: '1994 · Born', title: 'First breath', text: 'Tiny, loud and already curious about everything.', prop: { glyph: 'baby' }, bg: 'hospital', shape: 'arch', side: 'left' },
        { label: '2001 · School', title: 'First day', text: 'A backpack bigger than the kid wearing it, and a teacher who changed everything.', prop: { glyph: 'kid' }, bg: 'school', shape: 'round', side: 'right' },
        { label: '2013 · College', title: 'Late nights', text: 'Four years of questions, friends, and finding out what I actually love.', prop: { glyph: 'student' }, bg: 'campus', shape: 'arch', side: 'left' },
        { label: '2020 · Work', title: 'The first real job', text: 'A desk by the window and a team that taught me to build things that last.', prop: { glyph: 'worker' }, bg: 'office', shape: 'round', side: 'right' }
      ]
    },
    dog: {
      name: "A dog's life",
      count: 4,
      chapters: [
        { label: 'Week 1', title: 'Tiny paws', text: 'Found in a box, warm and wiggly.', prop: { glyph: 'puppy' }, bg: 'home', shape: 'arch', side: 'left' },
        { label: 'Month 6', title: 'Park days', text: 'Every stick is the best stick.', prop: { glyph: 'dog' }, bg: 'park', shape: 'round', side: 'right' },
        { label: 'Year 3', title: 'Beach summer', text: 'The first time the waves won.', prop: { glyph: 'dog' }, bg: 'beach', shape: 'arch', side: 'left' },
        { label: 'Today', title: 'Old and happy', text: 'Still the first to the door.', prop: { glyph: 'dog' }, bg: 'home', shape: 'round', side: 'right' }
      ]
    },
    her: {
      name: 'Her journey',
      count: 3,
      chapters: [
        { label: 'Chapter 1', title: 'Starting out', text: 'Small steps, big plans, a notebook full of ideas.', prop: { glyph: 'woman' }, bg: 'school', shape: 'arch', side: 'left' },
        { label: 'Chapter 2', title: 'On stage', text: 'Learning to speak up and be heard.', prop: { glyph: 'woman' }, bg: 'stage', shape: 'round', side: 'right' },
        { label: 'Chapter 3', title: 'Her own company', text: 'Built from a kitchen table, now a team of twelve.', prop: { glyph: 'founder' }, bg: 'office', shape: 'arch', side: 'left' }
      ]
    },
    brand: {
      name: 'Brand story',
      count: 3,
      chapters: [
        { label: 'Idea', title: 'It started at home', text: 'One problem, one kitchen, one promise.', prop: { glyph: 'founder' }, bg: 'home', shape: 'arch', side: 'left' },
        { label: 'Launch', title: 'First customers', text: 'Our first 100 orders came from friends of friends.', prop: { glyph: 'man' }, bg: 'stage', shape: 'round', side: 'right' },
        { label: 'Today', title: 'Thousands of happy people', text: 'Every product still ships with a handwritten note.', prop: { glyph: 'worker' }, bg: 'office', shape: 'arch', side: 'left' }
      ]
    }
  };

  function blankChapter(i) {
    return { label: 'Chapter ' + (i + 1), title: 'Title', text: 'Tell this part of the story.', prop: { glyph: 'kid' }, bg: 'home', shape: 'arch', side: i % 2 ? 'right' : 'left' };
  }

  function load() {
    var saved = store.load(null);
    if (!saved || !Array.isArray(saved.chapters)) return clone(PRESETS.life);
    return saved;
  }
  function clone(v) { return JSON.parse(JSON.stringify(v)); }

  function visualMarkup(ch) {
    var fb = PRESET_FALLBACK[ch.bg] || PRESET_FALLBACK.home;
    var bgStyle = ch.bgSrc
      ? 'background-image:url(' + esc(ch.bgSrc) + ')'
      : 'background:radial-gradient(120% 90% at 30% 10%,' + fb.a + ',' + fb.b + ')';
    var decor = ch.bgSrc ? '' : '<span class="tl__decor" aria-hidden="true">' + fb.glyph + '</span>';
    var prop = ch.propSrc
      ? '<img class="tl__prop" src="' + esc(ch.propSrc) + '" alt="" draggable="false" />'
      : '<span class="tl__propGlyph" aria-hidden="true">' + esc(PROP_GLYPH[ch.prop && ch.prop.glyph] || ch.prop && ch.prop.glyph || '🙂') + '</span>';
    return '<div class="tl__window tl__window--' + esc(ch.shape) + '" style="' + bgStyle + '">' +
      decor + prop + '</div>';
  }

  function render(root, cfg) {
    var chapters = cfg.chapters.slice(0, cfg.count || cfg.chapters.length);
    root.innerHTML = chapters.map(function (ch, i) {
      return '<article class="tl__ch tl__ch--' + ch.side + '" style="--i:' + i + '">' +
        '<div class="tl__text">' +
          '<span class="tl__label">' + esc(ch.label) + '</span>' +
          '<h3>' + esc(ch.title) + '</h3>' +
          '<p>' + esc(ch.text) + '</p>' +
        '</div>' +
        '<div class="tl__visual">' + visualMarkup(ch) + '</div>' +
      '</article>';
    }).join('');
    reveal(root);
  }

  var io = null;
  function reveal(root) {
    var items = root.querySelectorAll('.tl__ch');
    if (!('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }
    if (io) io.disconnect();
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) e.target.classList.add('is-in'); });
    }, { threshold: 0.25 });
    items.forEach(function (el) { io.observe(el); });
  }

  function init() {
    var root = document.getElementById('timelineList');
    var form = document.getElementById('tlEditor');
    if (!root || !form) return;

    var cfg = load();

    function saveAndRender() {
      store.save(cfg);
      render(root, cfg);
      drawEditor();
    }

    function drawEditor() {
      var count = cfg.count || cfg.chapters.length;
      var countSel = document.getElementById('tlCount');
      if (countSel) countSel.value = String(count);
      var list = document.getElementById('tlChapters');
      var presetOpts = Object.keys(PRESET_FALLBACK).map(function (k) {
        return '<option value="' + k + '">' + PRESET_FALLBACK[k].label + '</option>';
      }).join('');
      list.innerHTML = Array.from({ length: count }, function (_, i) {
        var ch = cfg.chapters[i] || blankChapter(i);
        return '<fieldset class="tl-edit" data-i="' + i + '"><legend>Chapter ' + (i + 1) + '</legend>' +
          '<label>Label <input type="text" data-k="label" maxlength="30" value="' + esc(ch.label) + '" /></label>' +
          '<label>Title <input type="text" data-k="title" maxlength="50" value="' + esc(ch.title) + '" /></label>' +
          '<label>Text <textarea data-k="text" maxlength="200">' + esc(ch.text) + '</textarea></label>' +
          '<div class="tl-edit__row">' +
            '<label>Background ' +
              '<select data-k="bg">' + presetOpts + '</select></label>' +
            '<label>Window shape <select data-k="shape">' +
              '<option value="arch"' + (ch.shape === 'arch' ? ' selected' : '') + '>Arch</option>' +
              '<option value="round"' + (ch.shape === 'round' ? ' selected' : '') + '>Rounded</option>' +
              '<option value="circle"' + (ch.shape === 'circle' ? ' selected' : '') + '>Circle</option>' +
            '</select></label>' +
            '<label>Window side <select data-k="side">' +
              '<option value="left"' + (ch.side === 'left' ? ' selected' : '') + '>Left</option>' +
              '<option value="right"' + (ch.side === 'right' ? ' selected' : '') + '>Right</option>' +
            '</select></label>' +
          '</div>' +
          '<div class="tl-edit__row">' +
            '<label class="tl-up">Background image <small>(fills the window only)</small>' +
              '<input type="file" accept="image/*" data-up="bg" /></label>' +
            '<label class="tl-up">Prop image <small>(cut-out PNG works best)</small>' +
              '<input type="file" accept="image/*" data-up="prop" /></label>' +
          '</div>' +
          '<div class="tl-edit__row"><button type="button" class="btn btn--ghost" data-clear="bg">Remove background image</button>' +
          '<button type="button" class="btn btn--ghost" data-clear="prop">Remove prop image</button></div>' +
          '<p class="hint" data-status></p>' +
          '</fieldset>';
      }).join('');
      /* set current preset selection for each chapter */
      list.querySelectorAll('fieldset').forEach(function (fs) {
        var i = +fs.getAttribute('data-i');
        var ch = cfg.chapters[i] || blankChapter(i);
        var sel = fs.querySelector('[data-k="bg"]');
        if (sel) sel.value = PRESET_FALLBACK[ch.bg] ? ch.bg : 'home';
      });
    }

    function ensureChapter(i) {
      if (!cfg.chapters[i]) cfg.chapters[i] = blankChapter(i);
      return cfg.chapters[i];
    }

    form.addEventListener('change', function (e) {
      var fs = e.target.closest('fieldset.tl-edit');
      if (!fs) return;
      var i = +fs.getAttribute('data-i');
      var ch = ensureChapter(i);
      var k = e.target.getAttribute('data-k');
      if (k) {
        ch[k] = e.target.value;
        if (k === 'bg') { ch.bgSrc = ''; }
        saveAndRender();
        return;
      }
      var up = e.target.getAttribute('data-up');
      if (up && e.target.files && e.target.files[0]) {
        var file = e.target.files[0];
        var status = fs.querySelector('[data-status]');
        var isProp = up === 'prop';
        S.readImage(file, { max: isProp ? 520 : 900, alpha: isProp }).then(function (data) {
          if (isProp) ch.propSrc = data; else ch.bgSrc = data;
          status.textContent = 'Saved.';
          saveAndRender();
        }, function () { status.textContent = 'That file could not be read.'; });
        e.target.value = '';
      }
    });

    form.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-clear]');
      if (!btn) return;
      var fs = btn.closest('fieldset.tl-edit');
      var ch = ensureChapter(+fs.getAttribute('data-i'));
      if (btn.getAttribute('data-clear') === 'bg') ch.bgSrc = ''; else ch.propSrc = '';
      saveAndRender();
    });

    var countSel = document.getElementById('tlCount');
    countSel.addEventListener('change', function () {
      cfg.count = +countSel.value;
      for (var i = 0; i < cfg.count; i++) ensureChapter(i);
      saveAndRender();
    });

    document.querySelectorAll('[data-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var p = PRESETS[btn.getAttribute('data-preset')];
        if (!p) return;
        cfg = clone(p);
        saveAndRender();
      });
    });

    var reset = document.getElementById('tlReset');
    if (reset) reset.addEventListener('click', function () {
      cfg = clone(PRESETS.life);
      saveAndRender();
    });

    saveAndRender();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window);
