// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-656906c8
(function (global) {
  'use strict';
  var FUSE = global.FUSE || {};
  var Controls = {};
  var defaults = {height: 100, opacity: 1};
  function loadSettings() {var saved = localStorage.getItem('fuse-controls'); return saved ? JSON.parse(saved) : defaults;}
  function saveSettings(settings) {localStorage.setItem('fuse-controls', JSON.stringify(settings));}
  function applySettings(settings) {var stage = document.querySelector('.stage'); if (!stage) return; stage.style.transform = 'scaleY(' + (settings.height / 100) + ')'; stage.style.transformOrigin = 'bottom center'; stage.style.opacity = settings.opacity.toString();}

  /* brand + background: used by the business templates (bear shirt, takeover headline/colour, strip background) */
  var BG_MODES = ['scene', 'clear', 'glass', 'dark', 'light'];
  function loadBrand() { try { return JSON.parse(localStorage.getItem('fuse-brand') || '{}'); } catch (e) { return {}; } }
  function saveBrand(b) { try { localStorage.setItem('fuse-brand', JSON.stringify(b)); } catch (e) { } }
  function applyBrand(b) {
    var F = global.FUSE = global.FUSE || {};
    F.Brand = F.Brand || {};
    if (b.name) F.Brand.name = b.name;
    if (b.color) F.Brand.color = b.color;
    F.bgMode = b.bg && b.bg !== 'scene' ? b.bg : null;
  }
  function buildBrandUI() {
    var b = loadBrand(), wrap = document.createElement('div'); wrap.className = 'fuse-controls-group fuse-controls-brand';
    wrap.innerHTML = '<label>Brand name</label><input type="text" class="fuse-text" maxlength="28" placeholder="Your Brand Here" value="' + (b.name || '').replace(/"/g, '&quot;') + '">' +
      '<label>Brand colour</label><input type="color" class="fuse-color" value="' + (b.color || '#e5443a') + '">' +
      '<label>Background</label><div class="fuse-chips">' + BG_MODES.map(function (m) { return '<button type="button" class="fuse-chip' + ((b.bg || 'scene') === m ? ' is-on' : '') + '" data-m="' + m + '">' + m + '</button>'; }).join('') + '</div>';
    var ti = wrap.querySelector('.fuse-text'), ci = wrap.querySelector('.fuse-color');
    ti.addEventListener('input', function () { b.name = this.value; applyBrand({ name: this.value || 'Your Brand Here', color: b.color, bg: b.bg }); saveBrand(b); });
    ci.addEventListener('input', function () { b.color = this.value; applyBrand(b); saveBrand(b); });
    wrap.addEventListener('click', function (e) {
      var m = e.target.getAttribute && e.target.getAttribute('data-m'); if (!m) return;
      b.bg = m; [].forEach.call(wrap.querySelectorAll('.fuse-chip'), function (c) { c.classList.toggle('is-on', c.getAttribute('data-m') === m); }); applyBrand(b); saveBrand(b);
    });
    return wrap;
  }
  applyBrand(loadBrand());
  function createUI() {var settings = loadSettings(); var container = document.createElement('div'); container.className = 'fuse-controls-container'; var icon = document.createElement('button'); icon.className = 'fuse-controls-icon'; icon.innerHTML = '⚙️'; var panel = document.createElement('div'); panel.className = 'fuse-controls-panel'; panel.setAttribute('hidden', ''); var hg = document.createElement('div'); hg.className = 'fuse-controls-group'; hg.innerHTML = '<label>Height</label><input type="range" id="fuse-height" min="20" max="150" value="' + settings.height + '" class="fuse-slider"><span class="fuse-value">' + settings.height + '%</span>'; var og = document.createElement('div'); og.className = 'fuse-controls-group'; og.innerHTML = '<label>Transparency</label><input type="range" id="fuse-opacity" min="0" max="100" value="' + (settings.opacity * 100) + '" class="fuse-slider"><span class="fuse-value">' + Math.round(settings.opacity * 100) + '%</span>'; var reset = document.createElement('button'); reset.className = 'fuse-controls-reset'; reset.textContent = 'Reset'; panel.appendChild(buildBrandUI()); panel.appendChild(hg); panel.appendChild(og); panel.appendChild(reset); container.appendChild(icon); container.appendChild(panel); icon.addEventListener('click', function () {panel.hasAttribute('hidden') ? panel.removeAttribute('hidden') : panel.setAttribute('hidden', '');}); var hi = hg.querySelector('input'); var hv = hg.querySelector('span'); hi.addEventListener('input', function () {settings.height = parseInt(this.value); hv.textContent = this.value + '%'; saveSettings(settings); applySettings(settings);}); var oi = og.querySelector('input'); var ov = og.querySelector('span'); oi.addEventListener('input', function () {settings.opacity = parseInt(this.value) / 100; ov.textContent = this.value + '%'; saveSettings(settings); applySettings(settings);}); reset.addEventListener('click', function () {settings = defaults; hi.value = defaults.height; hv.textContent = defaults.height + '%'; oi.value = defaults.opacity * 100; ov.textContent = '100%'; saveSettings(defaults); applySettings(defaults);}); return container;}
  function init() {var ui = createUI(); document.body.appendChild(ui); applySettings(loadSettings());}
  global.FUSE.Controls = Controls;
  if (document.readyState === 'loading') {document.addEventListener('DOMContentLoaded', init);} else {init();}
})(window);
