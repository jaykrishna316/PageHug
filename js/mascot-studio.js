// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-111f5969
/* =========================================================================
   mascot-studio.js — the "Desktop mascot" drawer.
   Design the mascot + reminders, preview live, download a ready-to-run zip.
   ========================================================================= */
(function () {
  'use strict';
  var MC = window.MascotCore, U = FUSE.util, esc = MC.esc;
  var KEY = 'fuse.mascot.v1';
  var store = U.store(KEY);
  var $ = function (s, r) { return (r || document).querySelector(s); };

  var cfg;
  cfg = MC.normalizeConfig(store.load(null) || MC.DEFAULT_CONFIG);

  var drawer = $('#mascotStudio'), scrim = $('#mascotScrim');
  if (!drawer) return;
  var previewTimer = 0;

  function save() { store.save(cfg); }
  function open() { drawer.removeAttribute('inert'); drawer.setAttribute('aria-hidden', 'false'); drawer.classList.add('is-open'); scrim.classList.add('is-on'); document.documentElement.classList.add('mascot-open'); }
  function close() { drawer.classList.remove('is-open'); scrim.classList.remove('is-on'); drawer.setAttribute('aria-hidden', 'true'); drawer.setAttribute('inert', ''); document.documentElement.classList.remove('mascot-open'); }

  /* ---- preview ---- */
  function renderPreview(reminder) {
    var host = $('#msPreview');
    var m = cfg.mascot;
    host.style.setProperty('--msize', m.size + 'px');
    host.dataset.corner = cfg.behavior.corner;
    $('#msArt').innerHTML = MC.art(m);
    var b = $('#msBubble');
    if (reminder) {
      b.hidden = false; b.className = 'bubble';
      b.innerHTML = MC.bubbleHTML(reminder);
      clearTimeout(previewTimer);
      previewTimer = setTimeout(function () { b.hidden = true; }, 9000);
      b.onclick = function (e) { if (e.target.closest('button')) b.hidden = true; };
    }
  }

  /* ---- reminder cards ---- */
  function everyParts(min) { return min % 60 === 0 && min >= 60 ? { n: min / 60, u: 60 } : { n: min, u: 1 }; }

  function remMarkup(r, i) {
    var ev = everyParts(r.everyMinutes);
    return '<div class="ms-rem" data-i="' + i + '">' +
      '<div class="ms-rem__top"><label class="ms-switch"><input type="checkbox" data-f="enabled" ' + (r.enabled ? 'checked' : '') + '/><span>On</span></label>' +
      '<div class="ms-rem__btns"><button type="button" class="chip" data-a="preview">▶ Preview</button><button type="button" class="chip" data-a="del" aria-label="Remove reminder">✕</button></div></div>' +
      '<div class="b-field"><label>Title</label><input type="text" data-f="title" maxlength="60" value="' + esc(r.title) + '"></div>' +
      '<div class="b-field"><label>Message</label><textarea data-f="text" rows="2" maxlength="240">' + esc(r.text) + '</textarea></div>' +
      '<div class="ms-row"><div class="b-field"><label>Every</label><div class="ms-every"><input type="number" min="1" max="999" data-f="n" value="' + ev.n + '">' +
      '<select data-f="u"><option value="1"' + (ev.u === 1 ? ' selected' : '') + '>minutes</option><option value="60"' + (ev.u === 60 ? ' selected' : '') + '>hours</option></select></div></div>' +
      '<div class="b-field"><label>First one after (min)</label><input type="number" min="0" max="1440" data-f="firstDelayMinutes" value="' + r.firstDelayMinutes + '"></div></div>' +
      '<div class="b-field"><label>GIF link</label><input type="url" data-f="gif" placeholder="https://media.giphy.com/…/your.gif" value="' + (r.gif.indexOf('data:') === 0 ? '' : esc(r.gif)) + '">' +
      '<div class="ms-up"><label class="upload upload--mini"><input type="file" data-f="gifFile" accept="image/gif,image/*" hidden><span class="upload__icon">↑</span><span>' + (r.gif.indexOf('data:') === 0 ? 'GIF uploaded ✓ (replace)' : 'or upload a GIF file') + '</span></label></div></div>' +
      '<div class="b-field"><label>Small picture (optional)</label><input type="url" data-f="image" placeholder="https://…/picture.png" value="' + (r.image.indexOf('data:') === 0 ? '' : esc(r.image)) + '">' +
      '<div class="ms-up"><label class="upload upload--mini"><input type="file" data-f="imageFile" accept="image/*" hidden><span class="upload__icon">↑</span><span>' + (r.image.indexOf('data:') === 0 ? 'Picture uploaded ✓ (replace)' : 'or upload a picture') + '</span></label></div></div>' +
      '</div>';
  }

  function renderList() {
    var list = $('#msList');
    list.innerHTML = cfg.reminders.map(remMarkup).join('') || '<p class="ms-empty">No reminders yet. Add one or pick a template below.</p>';
    $('#msAdd').disabled = cfg.reminders.length >= 8;
    $('#msCount').textContent = cfg.reminders.length + ' / 8';
  }

  function newId() { var n = 1; while (cfg.reminders.some(function (r) { return r.id === 'r' + n; })) n++; return 'r' + n; }
  function addReminder(base) {
    if (cfg.reminders.length >= 8) return;
    var r = MC.normalizeConfig({ reminders: [Object.assign({ id: newId(), title: 'New reminder', text: '', everyMinutes: 60, firstDelayMinutes: 1 }, base || {})] }).reminders[0];
    r.id = newId(); cfg.reminders.push(r); save(); renderList();
  }

  function syncEvery(card, r) {
    var n = Math.max(1, Number($('[data-f=n]', card).value) || 1), u = Number($('[data-f=u]', card).value) || 1;
    r.everyMinutes = Math.min(10080, n * u);
  }

  function onList(e) {
    var card = e.target.closest('.ms-rem'); if (!card) return;
    var r = cfg.reminders[+card.dataset.i]; if (!r) return;
    var a = e.target.closest('[data-a]');
    if (a && e.type === 'click') {
      if (a.dataset.a === 'del') { cfg.reminders.splice(+card.dataset.i, 1); save(); renderList(); }
      if (a.dataset.a === 'preview') renderPreview(r);
      return;
    }
    var f = e.target.dataset.f; if (!f) return;
    if (f === 'gifFile' || f === 'imageFile') {
      if (e.type !== 'change' || !e.target.files[0]) return;
      var isGif = f === 'gifFile', file = e.target.files[0];
      if (isGif && file.size > 6e6) { toast('That GIF is over 6 MB. Use a link instead, or a smaller one.'); return; }
      var done = function (src) { r[isGif ? 'gif' : 'image'] = src; save(); renderList(); renderPreview(r); };
      if (isGif && /gif$/i.test(file.type)) U.readRaw(file).then(done);
      else U.readImage(file, { max: isGif ? 480 : 160, alpha: true }).then(done);
      return;
    }
    if (e.type !== 'input' && e.type !== 'change') return;
    if (f === 'enabled') r.enabled = e.target.checked;
    else if (f === 'n' || f === 'u') syncEvery(card, r);
    else if (f === 'firstDelayMinutes') r.firstDelayMinutes = Math.max(0, Number(e.target.value) || 0);
    else if (f === 'title' || f === 'text' || f === 'gif' || f === 'image') r[f] = e.target.value;
    save();
  }

  function toast(msg) {
    var t = $('#msToast'); t.textContent = msg; t.classList.add('is-on');
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('is-on'); }, 3600);
  }

  /* ---- controls ---- */
  function bindSimple() {
    var kinds = $('#msKind');
    kinds.innerHTML = [['chicken', '🐔 Chicken'], ['owl', '🦉 Owl'], ['image', '🖼 My picture']].map(function (k) { return '<button type="button" data-v="' + k[0] + '">' + k[1] + '</button>'; }).join('');
    kinds.onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return;
      cfg.mascot.kind = b.dataset.v; save(); sync();
    };
    $('#msName').oninput = function (e) { cfg.mascot.name = e.target.value.slice(0, 30); save(); };
    $('#msSize').oninput = function (e) { cfg.mascot.size = +e.target.value; $('#msSizeOut').textContent = e.target.value + ' px'; save(); renderPreview(); };
    $('#msImgFile').onchange = function (e) {
      var f = e.target.files[0]; if (!f) return;
      var p = /gif$/i.test(f.type) && f.size < 3e6 ? U.readRaw(f) : U.readImage(f, { max: 360, alpha: true });
      p.then(function (src) { cfg.mascot.imageSrc = src; cfg.mascot.kind = 'image'; save(); sync(); });
    };
    var pal = $('#msPalettes');
    pal.innerHTML = Object.keys(MC.PALETTES).map(function (k) {
      var p = MC.PALETTES[k];
      return '<button type="button" class="ms-pal" data-k="' + k + '" title="' + p.label + '"><i style="background:' + p.cap + '"></i><i style="background:' + p.scarf + '"></i><span>' + p.label + '</span></button>';
    }).join('');
    pal.onclick = function (e) {
      var b = e.target.closest('.ms-pal'); if (!b) return;
      cfg.mascot.cap = MC.PALETTES[b.dataset.k].cap; cfg.mascot.scarf = MC.PALETTES[b.dataset.k].scarf; save(); sync();
    };
    var corner = $('#msCorner');
    corner.onclick = function (e) { var b = e.target.closest('button'); if (!b) return; cfg.behavior.corner = b.dataset.v; save(); sync(); };
    $('#msAhOn').onchange = function (e) { cfg.behavior.activeHours.enabled = e.target.checked; save(); sync(); };
    $('#msAhFrom').onchange = function (e) { cfg.behavior.activeHours.from = e.target.value || '08:00'; save(); };
    $('#msAhTo').onchange = function (e) { cfg.behavior.activeHours.to = e.target.value || '20:00'; save(); };
    $('#msSecs').oninput = function (e) { cfg.behavior.bubbleSeconds = Math.max(0, Math.min(300, +e.target.value || 0)); save(); };
    $('#msLogin').onchange = function (e) { cfg.behavior.launchAtLogin = e.target.checked; save(); };

    $('#msList').addEventListener('click', onList);
    $('#msList').addEventListener('input', onList);
    $('#msList').addEventListener('change', onList);
    $('#msAdd').onclick = function () { addReminder(); };
    var tpl = $('#msTpl');
    tpl.innerHTML = MC.TEMPLATES.map(function (t, i) { return '<button type="button" class="chip" data-i="' + i + '">' + esc(t.title) + '</button>'; }).join('');
    tpl.onclick = function (e) {
      var b = e.target.closest('.chip'); if (!b) return; var t = MC.TEMPLATES[+b.dataset.i];
      addReminder({ title: t.title, text: t.text, everyMinutes: t.every });
    };
    $('#msPeek').onclick = function () { var r = cfg.reminders.filter(function (x) { return x.enabled; })[0] || cfg.reminders[0]; if (r) renderPreview(r); else toast('Add a reminder first.'); };

    $('#msExport').onclick = function () { downloadBlob(new Blob([JSON.stringify(exportConfig().cfg, null, 2)], { type: 'application/json' }), 'config.json'); };
    $('#msImport').onchange = function (e) {
      var f = e.target.files[0]; if (!f) return;
      f.text().then(function (t) { cfg = MC.normalizeConfig(JSON.parse(t)); save(); sync(); toast('Config loaded.'); }).catch(function () { toast('That file is not a valid config.json.'); });
    };
    $('#msDownload').onclick = download;
  }

  function sync() {
    var m = cfg.mascot, b = cfg.behavior;
    Array.prototype.forEach.call($('#msKind').children, function (x) { x.classList.toggle('is-on', x.dataset.v === m.kind); });
    Array.prototype.forEach.call($('#msCorner').children, function (x) { x.classList.toggle('is-on', x.dataset.v === b.corner); });
    Array.prototype.forEach.call($('#msPalettes').children, function (x) { var p = MC.PALETTES[x.dataset.k]; x.classList.toggle('is-on', p.cap === m.cap && p.scarf === m.scarf); });
    $('#msImgRow').hidden = m.kind !== 'image';
    $('#msName').value = m.name; $('#msSize').value = m.size; $('#msSizeOut').textContent = m.size + ' px';
    $('#msAhOn').checked = b.activeHours.enabled; $('#msAhFrom').value = b.activeHours.from; $('#msAhTo').value = b.activeHours.to;
    $('#msAhRow').classList.toggle('is-off', !b.activeHours.enabled);
    $('#msSecs').value = b.bubbleSeconds; $('#msLogin').checked = b.launchAtLogin;
    renderList(); renderPreview();
  }

  /* ---- export: turn uploaded (data:) files into assets/ files ---- */
  function dataToBytes(src) {
    var m = /^data:([^;,]+)(;base64)?,(.*)$/.exec(src); if (!m) return null;
    var bytes = m[2] ? FUSE.zip.b64ToBytes(m[3]) : FUSE.zip.utf8(decodeURIComponent(m[3]));
    var ext = { 'image/gif': 'gif', 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' }[m[1]] || 'png';
    return { bytes: bytes, ext: ext };
  }
  function exportConfig() {
    var out = JSON.parse(JSON.stringify(cfg)), assets = [], n = 0;
    function conv(src, tag) {
      if (!src || src.indexOf('data:') !== 0) return src;
      var d = dataToBytes(src); if (!d) return '';
      var p = 'assets/' + tag + '-' + (++n) + '.' + d.ext;
      assets.push({ path: p, data: d.bytes }); return p;
    }
    out.mascot.imageSrc = conv(out.mascot.imageSrc, 'mascot');
    out.reminders.forEach(function (r) { r.gif = conv(r.gif, r.id + '-gif'); r.image = conv(r.image, r.id + '-pic'); });
    return { cfg: out, assets: assets };
  }
  function downloadBlob(blob, name) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }
  function packFiles() {
    var ex = exportConfig(), files = [];
    FUSE.mascotPack.forEach(function (f) {
      files.push({ path: 'school-mascot/' + f.path, data: f.bin ? FUSE.zip.b64ToBytes(f.data) : f.data, mode: f.mode });
    });
    files.push({ path: 'school-mascot/config.json', data: JSON.stringify(ex.cfg, null, 2) });
    ex.assets.forEach(function (a) { files.push({ path: 'school-mascot/' + a.path, data: a.bytes }); });
    return files;
  }
  function download() {
    if (!FUSE.mascotPack) { toast('The app files did not load. Reload the page.'); return; }
    var active = cfg.reminders.filter(function (r) { return r.enabled; }).length;
    if (!active) { toast('Turn on at least one reminder first.'); return; }
    downloadBlob(FUSE.zip.build(packFiles()), 'school-mascot.zip');
    $('#msAfter').hidden = false;
  }

  FUSE.MascotStudio = { open: open, close: close, config: function () { return cfg; }, packFiles: packFiles };

  bindSimple(); sync();
  ['openMascot', 'openMascotMid'].forEach(function (id) { var b = document.getElementById(id); if (b) b.addEventListener('click', open); });
  $('#closeMascot').onclick = close; scrim.onclick = close;
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && drawer.classList.contains('is-open')) close(); });
})();
