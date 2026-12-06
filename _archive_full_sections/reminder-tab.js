// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-6e05191f
/* =========================================================================
   reminder-tab.js — the "Reminders" tab: configure, preview, export/import
   ========================================================================= */
(function (global) {
  'use strict';

  function $(id) { return document.getElementById(id); }

  function init() {
    var widget = $('reminderWidget');
    if (!widget || !global.FUSE.Reminders) return;
    var rem = new global.FUSE.Reminders(widget);
    global.fuseReminders = rem;

    var f = {
      enabled: $('remEnabled'),
      title: $('remTitle'),
      text: $('remText'),
      every: $('remEvery'),
      unit: $('remUnit'),
      position: $('remPosition'),
      file: $('remFile'),
      fileName: $('remFileName'),
      clearMedia: $('remClearMedia'),
      preview: $('remPreview'),
      json: $('remJson'),
      importFile: $('remImport'),
      next: $('remNext')
    };

    function fillForm() {
      var c = rem.cfg;
      f.enabled.checked = !!c.enabled;
      f.title.value = c.title;
      f.text.value = c.text;
      f.every.value = c.every;
      f.unit.value = c.unit;
      f.position.value = c.position;
      f.fileName.textContent = c.media ? ('Using a ' + (c.mediaKind === 'gif' ? 'GIF' : 'image')) : 'No GIF or image yet.';
      f.json.textContent = rem.exportJSON();
      updateNext();
    }

    function updateNext() {
      var c = rem.cfg;
      if (!f.next) return;
      if (!c.enabled) f.next.textContent = 'Reminders are off.';
      else {
        var d = new Date(c.nextAt);
        f.next.textContent = 'Next reminder at ' + d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
      }
    }

    function collect() {
      return {
        enabled: f.enabled.checked,
        title: f.title.value.trim().slice(0, 60) || 'Reminder',
        text: f.text.value.trim().slice(0, 240),
        every: Math.max(1, Math.min(999, Math.round(+f.every.value || 1))),
        unit: f.unit.value,
        position: f.position.value
      };
    }

    function push(extra) {
      var next = Object.assign(collect(), extra || {});
      rem.update(next);
      fillForm();
    }

    ['remEnabled', 'remTitle', 'remText', 'remEvery', 'remUnit', 'remPosition'].forEach(function (id) {
      var el = $(id);
      if (el) el.addEventListener('change', function () { push({ nextAt: 0 }); });
    });

    if (f.file) {
      f.file.addEventListener('change', function () {
        var file = f.file.files && f.file.files[0];
        if (!file) return;
        global.FUSE.readReminderMedia(file).then(function (res) {
          push({ media: res.data, mediaKind: res.kind });
          f.preview.textContent = '';
        }, function (err) {
          f.preview.textContent = err.message || 'Could not read that file';
        });
        f.file.value = '';
      });
    }

    if (f.clearMedia) {
      f.clearMedia.addEventListener('click', function () { push({ media: '', mediaKind: '' }); });
    }

    var previewBtn = $('remPreviewBtn');
    if (previewBtn) previewBtn.addEventListener('click', function () { rem.show(); });

    var copyBtn = $('remCopy');
    if (copyBtn) copyBtn.addEventListener('click', function () {
      var text = rem.exportJSON();
      if (navigator.clipboard) navigator.clipboard.writeText(text).catch(function () {});
    });

    var dlBtn = $('remDownload');
    if (dlBtn) dlBtn.addEventListener('click', function () {
      var blob = new Blob([rem.exportJSON()], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'fuse-reminder.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    });

    if (f.importFile) {
      f.importFile.addEventListener('change', function () {
        var file = f.importFile.files && f.importFile.files[0];
        if (!file) return;
        var r = new FileReader();
        r.onload = function () {
          try { rem.importJSON(String(r.result)); fillForm(); f.preview.textContent = 'Reminder imported.'; }
          catch (e) { f.preview.textContent = 'That file is not reminder JSON.'; }
        };
        r.readAsText(file);
        f.importFile.value = '';
      });
    }

    setInterval(updateNext, 30000);
    fillForm();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window);
