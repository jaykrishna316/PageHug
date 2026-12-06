// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-d1b67aa1
/* =========================================================================
   builder.js — scene builder panel
   Writes into one settings object, calls back into main on every change.
   Also owns saved scenes (localStorage) and JSON import/export.
   ========================================================================= */
(function (global) {
  'use strict';

  var FUSE = global.FUSE;

  function $(id) { return document.getElementById(id); }
  function clone(v) { return JSON.parse(JSON.stringify(v)); }
  function uid() { return 'custom-' + Date.now().toString(36) + Math.floor(Math.random() * 999).toString(36); }

  var ACTION_COPY = {
    fuse: { action: 'Lighting the fuse', warn: 'Get back!' },
    candles: { action: 'Lighting the candles', warn: 'Almost there' },
    charge: { action: 'Charging it up', warn: 'Stand back' },
    kick: { action: 'Winding up a kick', warn: 'Here they come!' },
    open: { action: 'Unwrapping…', warn: 'What is inside?' },
    pull: { action: 'Pulling the plug', warn: 'Hold on…' }
  };

  function Builder(opts) {
    this.settings = opts.settings;
    this.onChange = opts.onChange || function () {};
    this.onPlay = opts.onPlay || function () {};
    this.onReset = opts.onReset || function () {};
    this.onScene = opts.onScene || function () {};
    this.onSaved = opts.onSaved || function () {};

    this.el = $('builder');
    this.scrim = $('builderScrim');
    this.closeBtn = $('closeBuilder');
    this.opener = null;
    this.open = false;

    this.refs = {
      templateGrid: $('templateGrid'),
      sceneName: $('sceneName'),
      backdropChips: $('backdropChips'),
      propChips: $('propChips'),
      actionChips: $('actionChips'),
      propX: $('propX'),
      propXOut: $('propXOut'),
      charEmoji: $('charEmoji'),
      charFile: $('charFile'),
      charFileName: $('charFileName'),
      charScale: $('charScale'),
      charScaleOut: $('charScaleOut'),
      charFlip: $('charFlip'),
      tLight: $('tLight'),
      tLightOut: $('tLightOut'),
      tFuse: $('tFuse'),
      tFuseOut: $('tFuseOut'),
      tLaunch: $('tLaunch'),
      tLaunchOut: $('tLaunchOut'),
      finaleChips: $('finaleChips'),
      shells: $('shells'),
      shellsOut: $('shellsOut'),
      finaleWord: $('finaleWord'),
      shake: $('shake'),
      savedScenes: $('savedScenes'),
      json: $('configJson'),
      importConfig: $('importConfig')
    };

    this.renderTemplates();
    this.renderChips();
    this.bind();
    this.renderSaved();
    this.sync();
  }

  Builder.prototype = {

    /* ---------- rendering --------------------------------------------- */

    renderTemplates: function () {
      var wrap = this.refs.templateGrid;
      if (!wrap) return;
      wrap.innerHTML = FUSE.scenes.map(function (scene) {
        var back = FUSE.backdropDefs[scene.backdrop] || {};
        var finale = scene.finale.type;
        return '<button class="template" type="button" data-template="' + scene.id + '">' +
          '<span class="template__art" style="--hue:' + (back.hue || '#ffb347') + ';--accent:' + (back.accent || '#6b4cff') + '">' +
            '<i class="template__orb"></i></span>' +
          '<span class="template__text"><strong>' + scene.name + '</strong>' +
          '<small>' + (back.label || scene.backdrop) + ' · ' + finale + '</small></span>' +
        '</button>';
      }).join('');
    },

    renderChips: function () {
      var back = this.refs.backdropChips;
      if (back) {
        back.innerHTML = Object.keys(FUSE.backdropDefs).map(function (key) {
          return '<button type="button" class="chip" data-backdrop-chip="' + key + '">' +
            FUSE.backdropDefs[key].label + '</button>';
        }).join('');
      }

      var prop = this.refs.propChips;
      if (prop) {
        prop.innerHTML = Object.keys(FUSE.propDefs).map(function (key) {
          return '<button type="button" class="chip" data-prop-chip="' + key + '">' +
            FUSE.propDefs[key].label + '</button>';
        }).join('');
      }

      var action = this.refs.actionChips;
      if (action) {
        var labels = (FUSE.labels && FUSE.labels.actions) || { fuse: 'Burn a fuse', candles: 'Light candles', charge: 'Charge up' };
        action.innerHTML = (FUSE.actionTypes || ['fuse', 'candles', 'charge']).map(function (key) {
          return '<button type="button" class="chip" data-action-chip="' + key + '">' + (labels[key] || key) + '</button>';
        }).join('');
      }

      var finale = this.refs.finaleChips;
      if (finale) {
        var fLabels = (FUSE.labels && FUSE.labels.finales) || { fireworks: '🎆 Fireworks', confetti: '🎉 Confetti', bubbles: '🫧 Bubbles', stars: '✨ Stars' };
        finale.innerHTML = (FUSE.finaleTypes || ['fireworks', 'confetti', 'bubbles', 'stars']).map(function (key) {
          return '<button type="button" class="chip" data-finale-chip="' + key + '">' + (fLabels[key] || key) + '</button>';
        }).join('');
      }
    },

    renderSaved: function () {
      var wrap = this.refs.savedScenes;
      if (!wrap) return;
      var list = FUSE.store.load();
      if (!list.length) {
        wrap.innerHTML = '<li class="saved__empty">No saved scenes yet. Build one and hit “Save scene”.</li>';
        return;
      }
      wrap.innerHTML = list.map(function (item) {
        var back = FUSE.backdropDefs[(item.config && item.config.backdrop)] || {};
        return '<li class="saved__item' + (item.id === this.settings.sceneId ? ' is-on' : '') + '">' +
          '<button type="button" class="saved__load" data-load="' + item.id + '">' +
            '<strong>' + item.name + '</strong>' +
            '<span>' + (back.label || 'Scene') + ' · ' + (item.config ? item.config.finale.type : '') + '</span>' +
          '</button>' +
          '<button type="button" class="saved__del" data-del="' + item.id + '" aria-label="Delete ' + item.name + '">✕</button>' +
        '</li>';
      }.bind(this)).join('');
    },

    /* ---------- bind -------------------------------------------------- */

    bind: function () {
      var self = this;
      var s = this.settings;
      var r = this.refs;

      ['openBuilder', 'openBuilderHero', 'openBuilderMid', 'openBuilderMid2'].forEach(function (id) {
        var btn = $(id);
        if (btn) btn.addEventListener('click', function () { self.show(btn); });
      });
      if (this.closeBtn) this.closeBtn.addEventListener('click', function () { self.hide(); });
      if (this.scrim) this.scrim.addEventListener('click', function () { self.hide(); });

      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && self.open) self.hide();
      });

      /* templates */
      if (r.templateGrid) {
        r.templateGrid.addEventListener('click', function (e) {
          var btn = e.target.closest('[data-template]');
          if (!btn) return;
          var scene = FUSE.getScene(btn.getAttribute('data-template'));
          if (!scene) return;
          self.loadConfig(FUSE.sceneToConfig(scene));
        });
      }

      /* chips */
      if (r.backdropChips) {
        r.backdropChips.addEventListener('click', function (e) {
          var btn = e.target.closest('[data-backdrop-chip]');
          if (!btn) return;
          s.backdrop = btn.getAttribute('data-backdrop-chip');
          self.commit();
        });
      }

      if (r.propChips) {
        r.propChips.addEventListener('click', function (e) {
          var btn = e.target.closest('[data-prop-chip]');
          if (!btn) return;
          s.prop = btn.getAttribute('data-prop-chip');
          var def = FUSE.propDefs[s.prop];
          s.action = def.action;
          s.copy.action = (ACTION_COPY[def.action] || {}).action || s.copy.action;
          s.copy.warn = (ACTION_COPY[def.action] || {}).warn || s.copy.warn;
          self.commit();
        });
      }

      if (r.actionChips) {
        r.actionChips.addEventListener('click', function (e) {
          var btn = e.target.closest('[data-action-chip]');
          if (!btn) return;
          s.action = btn.getAttribute('data-action-chip');
          s.copy.action = (ACTION_COPY[s.action] || {}).action || s.copy.action;
          s.copy.warn = (ACTION_COPY[s.action] || {}).warn || s.copy.warn;
          self.commit();
        });
      }

      if (r.finaleChips) {
        r.finaleChips.addEventListener('click', function (e) {
          var btn = e.target.closest('[data-finale-chip]');
          if (!btn) return;
          s.finale.type = btn.getAttribute('data-finale-chip');
          self.commit();
        });
      }

      /* scene name */
      if (r.sceneName) {
        r.sceneName.addEventListener('input', function () {
          s.sceneName = r.sceneName.value.slice(0, 40) || 'My scene';
          self.commit();
        });
      }

      /* prop position */
      if (r.propX) {
        r.propX.addEventListener('input', function () {
          s.propX = (+r.propX.value) / 100;
          r.propXOut.textContent = r.propX.value + '%';
          self.commit();
        });
      }

      /* hero kind */
      this.el.querySelectorAll('[data-kind]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          s.character.kind = btn.getAttribute('data-kind');
          s.copy.run = FUSE.copyFor({ character: s.character, action: s.action, copy: null }).run;
          self.sync();
          self.commit();
        });
      });

      if (r.charEmoji) {
        r.charEmoji.addEventListener('input', function () {
          s.character.emoji = r.charEmoji.value.trim() || '🧒';
          self.commit();
        });
      }

      if (r.charFile) {
        r.charFile.addEventListener('change', function () {
          var file = r.charFile.files && r.charFile.files[0];
          if (!file) return;
          var setSrc = function (src) {
            s.character.src = src;
            s.character.kind = 'image';
            r.charFileName.textContent = file.name + ' (' + Math.round(file.size / 1024) + ' KB)';
            self.sync();
            self.commit();
          };
          if (file.size > 2.2 * 1024 * 1024) {
            setSrc(URL.createObjectURL(file));
            self.toast('Large image — session only, not saved');
          } else {
            var reader = new FileReader();
            reader.onload = function () { setSrc(String(reader.result)); };
            reader.readAsDataURL(file);
          }
        });
      }

      if (r.charScale) {
        r.charScale.addEventListener('input', function () {
          s.character.scale = (+r.charScale.value) / 100;
          r.charScaleOut.textContent = r.charScale.value + '%';
          self.commit();
        });
      }

      if (r.charFlip) {
        r.charFlip.addEventListener('change', function () {
          s.character.flip = r.charFlip.checked;
          self.commit();
        });
      }

      /* timing */
      function timing() {
        var light = (+r.tLight.value) / 100;
        var fuse = (+r.tFuse.value) / 100;
        var launch = (+r.tLaunch.value) / 100;
        if (fuse < light + 0.06) {
          fuse = light + 0.07;
          r.tFuse.value = Math.round(fuse * 100);
        }
        if (launch < fuse + 0.03) {
          launch = fuse + 0.04;
          r.tLaunch.value = Math.round(launch * 100);
        }
        s.timing.lightStart = light;
        s.timing.fuseBurn = +fuse.toFixed(3);
        s.timing.finaleAt = +launch.toFixed(3);
        r.tLightOut.textContent = Math.round(light * 100) + '%';
        r.tFuseOut.textContent = Math.round(fuse * 100) + '%';
        r.tLaunchOut.textContent = Math.round(launch * 100) + '%';
        self.commit();
      }
      if (r.tLight) r.tLight.addEventListener('input', timing);
      if (r.tFuse) r.tFuse.addEventListener('input', timing);
      if (r.tLaunch) r.tLaunch.addEventListener('input', timing);

      /* finale */
      this.el.querySelectorAll('[data-palette]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          s.finale.palette = btn.getAttribute('data-palette');
          self.sync();
          self.commit();
        });
      });

      if (r.shells) {
        r.shells.addEventListener('input', function () {
          s.finale.shells = +r.shells.value;
          r.shellsOut.textContent = r.shells.value;
          self.commit();
        });
      }

      if (r.finaleWord) {
        r.finaleWord.addEventListener('input', function () {
          s.finale.word = r.finaleWord.value.slice(0, 24);
          self.commit();
        });
        r.finaleWord.addEventListener('blur', function () {
          if (!r.finaleWord.value.trim()) {
            r.finaleWord.value = 'BOOM';
            s.finale.word = 'BOOM';
            self.commit();
          }
        });
      }

      if (r.shake) {
        r.shake.addEventListener('change', function () {
          s.finale.shake = r.shake.checked;
          self.commit();
        });
      }

      /* play */
      var play = $('builderPlay');
      if (play) play.addEventListener('click', function () {
        self.hide();
        self.onPlay();
      });
      var reset = $('builderReset');
      if (reset) reset.addEventListener('click', function () { self.onReset(); });

      /* save / new */
      var save = $('saveScene');
      if (save) save.addEventListener('click', function () { self.save(); });
      var fresh = $('newScene');
      if (fresh) fresh.addEventListener('click', function () { self.startFresh(); });

      /* saved list */
      if (r.savedScenes) {
        r.savedScenes.addEventListener('click', function (e) {
          var load = e.target.closest('[data-load]');
          if (load) {
            self.loadSaved(load.getAttribute('data-load'));
            return;
          }
          var del = e.target.closest('[data-del]');
          if (del) self.removeSaved(del.getAttribute('data-del'));
        });
      }

      /* export / import */
      var copy = $('copyConfig');
      if (copy) copy.addEventListener('click', function () {
        self.copy(JSON.stringify(self.settings, null, 2), copy);
      });
      var download = $('downloadConfig');
      if (download) download.addEventListener('click', function () { self.download(); });

      if (r.importConfig) {
        r.importConfig.addEventListener('change', function () {
          var file = r.importConfig.files && r.importConfig.files[0];
          if (!file) return;
          var reader = new FileReader();
          reader.onload = function () {
            try {
              var cfg = JSON.parse(String(reader.result));
              self.loadConfig(cfg);
              self.toast('Scene imported');
            } catch (err) {
              self.toast('That file is not valid scene JSON');
            }
          };
          reader.readAsText(file);
          r.importConfig.value = '';
        });
      }
    },

    /* ---------- state -------------------------------------------------- */

    loadConfig: function (cfg) {
      var next = FUSE.normalizeConfig(cfg);
      Object.keys(next).forEach(function (k) { this.settings[k] = next[k]; }, this);
      this.sync();
      this.commit();
      this.onScene(this.settings);
    },

    startFresh: function () {
      var base = FUSE.sceneToConfig(FUSE.getScene('rocket'));
      base.sceneId = uid();
      base.sceneName = 'My scene';
      base.prop = 'none';
      base.action = 'charge';
      base.backdrop = 'space';
      base.finale.type = 'stars';
      base.finale.palette = 'ice';
      base.finale.word = 'WISH';
      base.copy = { run: 'Off we go', action: 'Charging it up', warn: 'Stand back', launch: 'Ta-da!' };
      this.loadConfig(base);
      this.toast('Fresh scene — make it yours');
    },

    save: function () {
      var s = this.settings;
      var name = (s.sceneName || 'My scene').trim() || 'My scene';
      var id = s.sceneId && s.sceneId.indexOf('custom-') === 0 ? s.sceneId : uid();
      var cfg = clone(s);
      cfg.sceneId = id;
      cfg.sceneName = name;

      var list = FUSE.store.load();
      var existing = -1;
      for (var i = 0; i < list.length; i++) if (list[i].id === id) existing = i;
      var item = {
        id: id,
        name: name,
        blurb: 'Saved ' + new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        config: cfg
      };
      if (existing >= 0) list[existing] = item;
      else list.unshift(item);
      if (list.length > 20) list = list.slice(0, 20);

      if (!FUSE.store.save(list)) {
        this.toast('Could not save — browser storage is full');
        return;
      }
      s.sceneId = id;
      s.sceneName = name;
      this.renderSaved();
      this.sync();
      this.onSaved();
      this.toast('Saved “' + name + '”');
    },

    loadSaved: function (id) {
      var list = FUSE.store.load();
      for (var i = 0; i < list.length; i++) {
        if (list[i].id === id) {
          this.loadConfig(list[i].config);
          this.toast('Loaded “' + list[i].name + '”');
          return;
        }
      }
    },

    removeSaved: function (id) {
      var list = FUSE.store.load();
      var name = id;
      var next = list.filter(function (item) {
        if (item.id === id) name = item.name;
        return item.id !== id;
      });
      if (!global.confirm('Delete “' + name + '”?')) return;
      FUSE.store.save(next);
      if (this.settings.sceneId === id) {
        this.settings.sceneId = 'custom';
      }
      this.renderSaved();
      this.onSaved();
      this.toast('Deleted');
    },

    download: function () {
      var blob = new Blob([JSON.stringify(this.settings, null, 2)], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = (this.settings.sceneName || 'fuse-scene').toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    },

    commit: function () {
      if (this.refs.sceneName && document.activeElement !== this.refs.sceneName) {
        this.refs.sceneName.value = this.settings.sceneName || '';
      }
      this.syncChrome();
      if (this.refs.json) this.refs.json.textContent = JSON.stringify(this.settings, null, 2);
      this.onChange(this.settings);
    },

    syncChrome: function () {
      var s = this.settings;
      var r = this.refs;

      this.el.querySelectorAll('[data-kind]').forEach(function (b) {
        b.classList.toggle('is-on', b.getAttribute('data-kind') === s.character.kind);
      });
      this.el.querySelectorAll('[data-kind-field]').forEach(function (f) {
        f.hidden = f.getAttribute('data-kind-field') !== s.character.kind;
      });
      this.el.querySelectorAll('[data-palette]').forEach(function (b) {
        b.classList.toggle('is-on', b.getAttribute('data-palette') === s.finale.palette);
      });

      function mark(sel, attr, value) {
        this.el.querySelectorAll(sel).forEach(function (b) {
          b.classList.toggle('is-on', b.getAttribute(attr) === value);
        });
      }
      mark.call(this, '[data-backdrop-chip]', 'data-backdrop-chip', s.backdrop);
      mark.call(this, '[data-prop-chip]', 'data-prop-chip', s.prop);
      mark.call(this, '[data-action-chip]', 'data-action-chip', s.action);
      mark.call(this, '[data-finale-chip]', 'data-finale-chip', s.finale.type);
      this.el.querySelectorAll('[data-template]').forEach(function (b) {
        b.classList.toggle('is-on', b.getAttribute('data-template') === s.sceneId);
      });

      if (r.sceneName && document.activeElement !== r.sceneName) r.sceneName.value = s.sceneName || '';
      if (r.charEmoji) r.charEmoji.value = s.character.emoji;
      if (r.charScale) r.charScale.value = Math.round(s.character.scale * 100);
      if (r.charScaleOut) r.charScaleOut.textContent = Math.round(s.character.scale * 100) + '%';
      if (r.charFlip) r.charFlip.checked = s.character.flip;

      if (r.charFileName) {
        if (s.character.kind !== 'image') r.charFileName.textContent = 'No file chosen yet.';
        else if (s.character.src.indexOf('data:') === 0) r.charFileName.textContent = 'Custom image loaded';
        else if (s.character.src) r.charFileName.textContent = 'Using ' + s.character.src.slice(0, 40);
        else r.charFileName.textContent = 'No file chosen yet.';
      }

      if (r.tLight) {
        r.tLight.value = Math.round(s.timing.lightStart * 100);
        r.tFuse.value = Math.round(s.timing.fuseBurn * 100);
        r.tLaunch.value = Math.round(s.timing.finaleAt * 100);
        r.tLightOut.textContent = Math.round(s.timing.lightStart * 100) + '%';
        r.tFuseOut.textContent = Math.round(s.timing.fuseBurn * 100) + '%';
        r.tLaunchOut.textContent = Math.round(s.timing.finaleAt * 100) + '%';
      }

      if (r.propX) {
        r.propX.value = Math.round(s.propX * 100);
        r.propXOut.textContent = Math.round(s.propX * 100) + '%';
      }
      if (r.shells) {
        r.shells.value = s.finale.shells;
        r.shellsOut.textContent = s.finale.shells;
      }
      if (r.finaleWord && document.activeElement !== r.finaleWord) r.finaleWord.value = s.finale.word;
      if (r.shake) r.shake.checked = s.finale.shake;
    },

    sync: function () {
      this.syncChrome();
      if (this.refs.json) this.refs.json.textContent = JSON.stringify(this.settings, null, 2);
    },

    show: function (opener) {
      this.opener = opener || document.activeElement;
      this.open = true;
      this.el.classList.add('is-open');
      this.el.removeAttribute('inert');
      this.el.setAttribute('aria-hidden', 'false');
      this.scrim.classList.add('is-on');
      document.body.classList.add('builder-open');
      this.sync();
      var self = this;
      setTimeout(function () { if (self.closeBtn) self.closeBtn.focus(); }, 60);
    },

    hide: function () {
      this.open = false;
      this.el.classList.remove('is-open');
      this.el.setAttribute('inert', '');
      this.el.setAttribute('aria-hidden', 'true');
      this.scrim.classList.remove('is-on');
      document.body.classList.remove('builder-open');
      if (this.opener && this.opener.focus) this.opener.focus();
    },

    copy: function (text, btn) {
      var done = function () {
        if (!btn) return;
        var old = btn.textContent;
        btn.textContent = 'Copied ✓';
        setTimeout(function () { btn.textContent = old; }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () {
          fallbackCopy(text); done();
        });
      } else {
        fallbackCopy(text); done();
      }
    },

    toast: function (msg) {
      var el = document.createElement('div');
      el.className = 'builder__toast';
      el.textContent = msg;
      this.el.appendChild(el);
      setTimeout(function () { el.classList.add('is-on'); }, 20);
      setTimeout(function () {
        el.classList.remove('is-on');
        setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 300);
      }, 2200);
    }
  };

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
  }

  global.FUSE = global.FUSE || {};
  global.FUSE.Builder = Builder;
})(window);
