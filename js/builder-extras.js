// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-431e880b
/* =========================================================================
   builder-extras.js — builder controls for the newer scenes
     · hero quick picks (kid / dog / cat / man / woman / robot)
     · finale preview + finale note
     · marketing pictures for the ant parade and the gift card
     · timeline editor: presets, 2–4 chapters, text + prop picture +
       backdrop window per chapter
   It extends Builder.prototype, so builder.js itself stays as it was.
   ========================================================================= */
(function (global) {
  'use strict';

  var FUSE = global.FUSE;
  var U = FUSE.util;
  var B = FUSE.Builder.prototype;
  var origBind = B.bind;
  var origSync = B.syncChrome;

  var QUICK = [
    { key: 'kid', glyph: '🧒', label: 'Kid', kind: 'kid' },
    { key: 'dog', glyph: '🐕', label: 'Dog', kind: 'emoji', emoji: '🐕' },
    { key: 'cat', glyph: '🐈', label: 'Cat', kind: 'emoji', emoji: '🐈' },
    { key: 'man', glyph: '🧔', label: 'Man', kind: 'emoji', emoji: '🧔' },
    { key: 'woman', glyph: '👩', label: 'Woman', kind: 'emoji', emoji: '👩' },
    { key: 'robot', glyph: '🤖', label: 'Robot', kind: 'emoji', emoji: '🤖' }
  ];

  function el(html) {
    var t = document.createElement('div');
    t.innerHTML = html.trim();
    return t.firstChild;
  }

  function sectionByTitle(root, title) {
    var heads = root.querySelectorAll('.b-section > h3');
    for (var i = 0; i < heads.length; i++) {
      if (heads[i].textContent.trim() === title) return heads[i].parentNode;
    }
    return null;
  }

  B.bind = function () {
    origBind.call(this);
    try { init(this); } catch (e) { if (global.console) console.error('builder-extras', e); }
  };

  B.syncChrome = function () {
    origSync.call(this);
    if (this._x) sync(this);
  };

  function init(b) {
    var root = b.el;
    var s = b.settings;
    var x = b._x = { tlKey: '' };

    /* ---- hero quick picks ---- */
    var hero = sectionByTitle(root, 'Hero');
    if (hero) {
      var quick = el(
        '<div class="b-field"><span class="b-label">Quick picks</span><div class="b-heroes" data-quick-heroes>' +
        QUICK.map(function (q) {
          return '<button type="button" class="chip" data-quick="' + q.key + '" title="' + q.label + '">' + q.glyph + ' ' + q.label + '</button>';
        }).join('') + '</div></div>');
      hero.insertBefore(quick, hero.querySelector('.seg'));
      quick.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-quick]');
        if (!btn) return;
        var q = QUICK.filter(function (i) { return i.key === btn.getAttribute('data-quick'); })[0];
        s.character.kind = q.kind;
        if (q.emoji) s.character.emoji = q.emoji;
        s.copy.run = FUSE.copyFor({ character: s.character, action: s.action, copy: null }).run;
        b.sync();
        b.commit();
      });
    }

    /* ---- finale: preview + note ---- */
    var fin = sectionByTitle(root, 'Finale');
    if (fin) {
      var chipsField = fin.querySelector('#finaleChips').parentNode;
      var prev = el(
        '<div class="b-field"><button class="btn btn--hot" id="finalePreview" type="button">▶ Preview this finale</button>' +
        '<p class="hint">Pick a style above, then preview it. Ant parade and Gift card play inside the strip; ' +
        '“Drain the page” takes over the whole page — use Reset to bring it back.</p></div>');
      chipsField.parentNode.insertBefore(prev, chipsField.nextSibling);
      prev.querySelector('#finalePreview').addEventListener('click', function () {
        b.hide();
        b.onPlay();
      });

      var wordField = fin.querySelector('#finaleWord').parentNode;
      var note = el(
        '<div class="b-field"><label for="finaleNote">Message under it</label>' +
        '<input type="text" id="finaleNote" maxlength="120" placeholder="Shown with the ants, the card and the drained page" />' +
        '</div>');
      wordField.parentNode.insertBefore(note, wordField.nextSibling);
      x.note = note.querySelector('#finaleNote');
      x.note.addEventListener('input', function () {
        s.finale.note = x.note.value.slice(0, 120);
        b.commit();
      });
    }

    /* ---- marketing pictures ---- */
    var prod = el(
      '<section class="b-section" id="prodSection"><h3>Marketing pictures</h3>' +
      '<p class="hint" style="margin:0 0 10px">Used by <strong>Ant parade</strong> (each ant carries one) and <strong>Gift card</strong> (the card shows them). Up to 6, saved in this browser.</p>' +
      '<label class="upload upload--mini" for="prodFiles"><span class="upload__icon" aria-hidden="true">＋</span><span>Add product pictures</span></label>' +
      '<input type="file" id="prodFiles" accept="image/*" multiple hidden />' +
      '<div class="b-url" style="margin-top:10px"><input type="url" id="prodUrl" placeholder="…or paste an image URL and press Enter" /></div>' +
      '<div class="b-thumbs" id="prodThumbs"></div>' +
      '<div class="b-actions" style="margin-top:12px"><button class="btn btn--ghost" id="prodClear" type="button">Back to samples</button>' +
      '<button class="btn btn--ghost" id="prodPlay" type="button">▶ Preview</button></div>' +
      '<p class="hint" id="prodStatus">Showing the built-in sample products.</p></section>');
    if (fin) fin.parentNode.insertBefore(prod, fin.nextSibling);
    x.prod = prod;

    function drawThumbs() {
      var items = FUSE.products.custom();
      var list = items.length ? items : FUSE.products.sample;
      prod.querySelector('#prodThumbs').innerHTML = list.slice(0, 6).map(function (it) {
        return FUSE.products.tile(it, 'ptile');
      }).join('');
      prod.querySelector('#prodStatus').textContent = items.length
        ? items.length + ' picture' + (items.length > 1 ? 's' : '') + ' saved.'
        : 'Showing the built-in sample products.';
    }
    x.drawThumbs = drawThumbs;
    drawThumbs();

    prod.querySelector('#prodFiles').addEventListener('change', function (e) {
      var files = Array.prototype.slice.call(e.target.files || [], 0, 6);
      if (!files.length) return;
      Promise.all(files.map(function (f) {
        return U.readImage(f, { max: 420 }).then(function (src) {
          return { label: f.name.replace(/\.[^.]+$/, '').slice(0, 24), src: src };
        });
      })).then(function (items) {
        var merged = FUSE.products.custom().concat(items).slice(-6);
        if (!FUSE.products.save(merged)) b.toast('Browser storage is full');
        drawThumbs();
      }, function () { b.toast('One of those files could not be read'); });
      e.target.value = '';
    });
    prod.querySelector('#prodUrl').addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;
      var url = e.target.value.trim();
      if (!/^https?:\/\//i.test(url)) { b.toast('That does not look like an image URL'); return; }
      FUSE.products.save(FUSE.products.custom().concat([{ label: 'Image', src: url }]).slice(-6));
      e.target.value = '';
      drawThumbs();
    });
    prod.querySelector('#prodClear').addEventListener('click', function () {
      FUSE.products.clear();
      drawThumbs();
    });
    prod.querySelector('#prodPlay').addEventListener('click', function () {
      b.hide();
      b.onPlay();
    });

    /* ---- timeline editor ---- */
    var timing = sectionByTitle(root, 'Timing');
    var tl = el(
      '<section class="b-section" id="tlSection" hidden><h3>Timeline</h3>' +
      '<p class="hint" style="margin:0 0 10px">The strip is split into 2–4 chapters. Each has its own text, a prop picture and a small backdrop window. Start from a preset:</p>' +
      '<div class="b-presets" id="tlPresets"></div>' +
      '<div id="tlChapters"></div>' +
      '<div class="b-actions" style="margin-top:12px"><button class="btn btn--ghost" id="tlAdd" type="button">+ Add chapter</button>' +
      '<button class="btn btn--ghost" id="tlPlay" type="button">▶ Play the end</button></div></section>');
    if (timing) timing.parentNode.insertBefore(tl, timing);
    x.tl = tl;

    tl.querySelector('#tlPresets').innerHTML = Object.keys(FUSE.chapterPresets).map(function (k) {
      var p = FUSE.chapterPresets[k];
      return '<button type="button" class="b-preset" data-preset="' + k + '"><span class="b-preset__glyphs">' +
        p.chapters.map(function (c) { return c.hero; }).join(' ') + '</span><strong>' + U.esc(p.name) + '</strong><small>' + U.esc(p.blurb) + '</small></button>';
    }).join('');

    tl.addEventListener('click', function (e) {
      var pre = e.target.closest('[data-preset]');
      if (pre) {
        var p = FUSE.chapterPresets[pre.getAttribute('data-preset')];
        s.chapters = U.clone(p.chapters);
        s.character.kind = 'emoji';
        s.character.emoji = p.hero;
        x.tlKey = '';
        b.sync();
        b.commit();
        return;
      }
      if (e.target.closest('#tlAdd')) {
        if ((s.chapters || []).length >= 4) { b.toast('Four chapters is the limit'); return; }
        s.chapters.push({ label: 'Next', title: 'A new chapter', text: 'Say something here.', bg: 'city', glyph: '⭐', hero: '' });
        x.tlKey = '';
        b.sync();
        b.commit();
        return;
      }
      if (e.target.closest('#tlPlay')) { b.hide(); b.onPlay(); return; }
      var rm = e.target.closest('[data-ch-remove]');
      if (rm) {
        if (s.chapters.length <= 2) { b.toast('Keep at least two chapters'); return; }
        s.chapters.splice(+rm.getAttribute('data-ch-remove'), 1);
        x.tlKey = '';
        b.sync();
        b.commit();
        return;
      }
      var pick = e.target.closest('[data-ch-pick]');
      if (pick) {
        var inp = tl.querySelector('[data-ch-file="' + pick.getAttribute('data-ch-pick') + '"]');
        if (inp) inp.click();
        return;
      }
      var clr = e.target.closest('[data-ch-clear]');
      if (clr) {
        var parts = clr.getAttribute('data-ch-clear').split(':');
        s.chapters[+parts[0]][parts[1]] = '';
        x.tlKey = '';
        b.sync();
        b.commit();
      }
    });

    tl.addEventListener('input', function (e) {
      var f = e.target.getAttribute && e.target.getAttribute('data-ch-field');
      if (!f) return;
      var i = +e.target.getAttribute('data-ch-i');
      s.chapters[i][f] = e.target.value;
      b.commit();
    });

    tl.addEventListener('change', function (e) {
      var spec = e.target.getAttribute && e.target.getAttribute('data-ch-file');
      if (spec) {
        var parts = spec.split(':');
        var i = +parts[0], key = parts[1];
        var file = e.target.files && e.target.files[0];
        if (!file) return;
        U.readImage(file, key === 'propSrc' ? { max: 420, alpha: true } : { max: 640 }).then(function (src) {
          s.chapters[i][key] = src;
          x.tlKey = '';
          b.sync();
          b.commit();
        }, function () { b.toast('That image could not be read'); });
        e.target.value = '';
      }
    });
  }

  function chapterRow(c, i, n) {
    var bgOpts = FUSE.windowKeys.map(function (k) {
      return '<option value="' + k + '"' + (c.bg === k ? ' selected' : '') + '>' + U.esc(FUSE.windowLabels[k]) + '</option>';
    }).join('');
    function pic(key, label) {
      var has = !!c[key];
      return '<div class="b-pic"><span class="b-mini">' + label + '</span>' +
        '<button type="button" class="b-pic__btn' + (has ? ' has-pic' : '') + '" data-ch-pick="' + i + ':' + key + '"' +
        (has ? ' style="background-image:url(' + U.esc(c[key]) + ')"' : '') + '>' + (has ? 'Replace' : 'Upload image') + '</button>' +
        '<input type="file" accept="image/*" hidden data-ch-file="' + i + ':' + key + '" />' +
        (has ? '<button type="button" class="b-pic__clear" data-ch-clear="' + i + ':' + key + '">Remove</button>' : '') + '</div>';
    }
    return '<div class="b-chapter"><div class="b-chapter__head"><span>Chapter ' + (i + 1) + '</span>' +
      (n > 2 ? '<button type="button" class="b-pic__clear" data-ch-remove="' + i + '">Remove</button>' : '') + '</div>' +
      '<div class="b-chapter__row"><input type="text" maxlength="22" placeholder="Label (Age 6)" value="' + U.esc(c.label) + '" data-ch-field="label" data-ch-i="' + i + '" />' +
      '<input type="text" maxlength="34" placeholder="Title" value="' + U.esc(c.title) + '" data-ch-field="title" data-ch-i="' + i + '" /></div>' +
      '<input type="text" maxlength="90" placeholder="One line of text" value="' + U.esc(c.text) + '" data-ch-field="text" data-ch-i="' + i + '" />' +
      '<div class="b-chapter__row b-chapter__row--3">' +
        '<div class="b-pic"><span class="b-mini">Backdrop</span><select data-ch-field="bg" data-ch-i="' + i + '">' + bgOpts + '</select></div>' +
        '<div class="b-pic"><span class="b-mini">Prop emoji</span><input type="text" maxlength="8" value="' + U.esc(c.glyph) + '" data-ch-field="glyph" data-ch-i="' + i + '" /></div>' +
        '<div class="b-pic"><span class="b-mini">Hero emoji</span><input type="text" maxlength="8" value="' + U.esc(c.hero) + '" data-ch-field="hero" data-ch-i="' + i + '" /></div>' +
      '</div>' +
      '<div class="b-chapter__row">' + pic('propSrc', 'Prop picture (replaces emoji)') + pic('bgSrc', 'Backdrop picture (this window only)') + '</div></div>';
  }

  function sync(b) {
    var s = b.settings;
    var x = b._x;
    var isTl = s.prop === 'chapters';
    if (isTl && (!s.chapters || s.chapters.length < 2)) {
      s.chapters = U.clone(FUSE.chapterPresets.life.chapters);
    }
    x.tl.hidden = !isTl;
    if (x.note && document.activeElement !== x.note) x.note.value = s.finale.note || '';

    var quick = b.el.querySelector('[data-quick-heroes]');
    if (quick) {
      quick.querySelectorAll('[data-quick]').forEach(function (btn) {
        var q = QUICK.filter(function (i) { return i.key === btn.getAttribute('data-quick'); })[0];
        var on = q.kind === 'kid' ? s.character.kind === 'kid' : (s.character.kind === 'emoji' && s.character.emoji === q.emoji);
        btn.classList.toggle('is-on', on);
      });
    }

    if (isTl) {
      var key = [s.sceneId, s.chapters.length, s.chapters.map(function (c) { return (c.bgSrc ? 1 : 0) + '' + (c.propSrc ? 1 : 0) + c.title; }).join('|')].join('#');
      if (key !== x.tlKey && !(document.activeElement && x.tl.contains(document.activeElement) && document.activeElement.tagName === 'INPUT')) {
        x.tlKey = key;
        x.tl.querySelector('#tlChapters').innerHTML = s.chapters.map(function (c, i) {
          return chapterRow(c, i, s.chapters.length);
        }).join('');
      }
      x.tl.querySelector('#tlAdd').disabled = s.chapters.length >= 4;
    }
  }
})(window);
