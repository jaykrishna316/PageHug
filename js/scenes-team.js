// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-ee210dd4
(function (global) {
  'use strict';

  var FUSE = global.FUSE;

  /* ---------- prop + scene definition ------------------------------------ */

  var P = FUSE.propDefs;
  P.team = {
    label: 'Team',
    base: 'spark',
    scale: 0.3,
    widthRatio: 1,
    anchor: { x: 0.5, y: 0.5 },
    action: 'charge'
  };

  var S = FUSE.scenes;
  var sceneId = 'team-assembly';

  S.push({
    id: sceneId,
    name: 'Team Assembly',
    blurb: 'Three people meet and walk together into an office building.',
    backdrop: 'yard',
    prop: 'team',
    propX: 0.5,
    hero: { kind: 'kid' },
    action: 'charge',
    finale: { type: 'throw', word: 'TEAM' },
    timing: { lightStart: 0.35, fuseBurn: 0.7, finaleAt: 0.965 }
  });

  /* ---------- state variables -------------------------------------------- */

  var handleEl = null, p1 = null, p2 = null, p3 = null, office = null, banner = null;

  /* ---------- configure --------------------------------------------------- */

  function configure(el) {
    handleEl = el;
    var scenery = el.querySelector('.scenery');
    if (!scenery) return;

    // Clear and rebuild
    scenery.innerHTML = '';

    // Blue gradient background
    var bg = document.createElement('div');
    bg.style.cssText = 'position: absolute; top: 0; left: 0; right: 0; bottom: 0; background: linear-gradient(135deg, #87CEEB 0%, #E0F6FF 100%);';
    scenery.appendChild(bg);

    // Person 1 (red)
    p1 = document.createElement('div');
    p1.className = 'team-person';
    p1.style.cssText = 'position: absolute; bottom: 100px; left: 50px; width: 40px; height: 60px; background: #FF6B6B; border-radius: 20px; opacity: 1; transition: all 0.016s linear;';
    scenery.appendChild(p1);

    // Person 2 (teal)
    p2 = document.createElement('div');
    p2.className = 'team-person';
    p2.style.cssText = 'position: absolute; bottom: 100px; left: 150px; width: 40px; height: 60px; background: #4ECDC4; border-radius: 20px; opacity: 0; transition: all 0.016s linear;';
    scenery.appendChild(p2);

    // Person 3 (green)
    p3 = document.createElement('div');
    p3.className = 'team-person';
    p3.style.cssText = 'position: absolute; bottom: 100px; left: 250px; width: 40px; height: 60px; background: #95E1D3; border-radius: 20px; opacity: 0; transition: all 0.016s linear;';
    scenery.appendChild(p3);

    // Office building
    office = document.createElement('div');
    office.className = 'team-office';
    office.style.cssText = 'position: absolute; bottom: 50px; right: 30px; width: 100px; height: 120px; background: #8B7355; border-radius: 8px; opacity: 0.7; transition: all 0.016s linear;';
    scenery.appendChild(office);

    // Team banner
    banner = document.createElement('div');
    banner.className = 'team-banner';
    banner.style.cssText = 'position: absolute; top: 40px; left: 50%; transform: translateX(-50%); color: white; font-size: 48px; font-weight: bold; opacity: 0; text-shadow: 2px 2px 4px rgba(0,0,0,0.5); z-index: 10; transition: opacity 0.016s linear;';
    banner.textContent = 'TEAM';
    scenery.appendChild(banner);
  }

  /* ---------- update ----------------------------------------------------- */

  function update(p) {
    if (!handleEl || !p1 || !p2 || !p3 || !office || !banner) return;

    // Phase 1: 0.0-0.2 — Person 1 walks from left toward center
    if (p < 0.2) {
      var phase1 = p / 0.2;
      p1.style.left = (50 + phase1 * 250) + 'px';
      p1.style.opacity = '1';
      p2.style.opacity = '0';
      p3.style.opacity = '0';
      office.style.opacity = '0';
      banner.style.opacity = '0';
    }
    // Phase 2: 0.2-0.4 — Person 2 appears and walks to meet Person 1
    else if (p < 0.4) {
      var phase2 = (p - 0.2) / 0.2;
      p1.style.left = '300px';
      p1.style.opacity = '1';
      p2.style.left = (150 + phase2 * 150) + 'px';
      p2.style.opacity = '1';
      p3.style.opacity = '0';
      office.style.opacity = '0.3';
      banner.style.opacity = '0';
    }
    // Phase 3: 0.4-0.6 — Person 3 appears and walks to join the group
    else if (p < 0.6) {
      var phase3 = (p - 0.4) / 0.2;
      p1.style.left = '300px';
      p1.style.opacity = '1';
      p2.style.left = '300px';
      p2.style.opacity = '1';
      p3.style.left = (250 + phase3 * 150) + 'px';
      p3.style.opacity = '1';
      office.style.opacity = '0.4';
      banner.style.opacity = '0';
    }
    // Phase 4: 0.6-0.85 — All three walk together toward the office
    else if (p < 0.85) {
      var phase4 = (p - 0.6) / 0.25;
      var groupX = 300 + phase4 * 400;
      p1.style.left = groupX + 'px';
      p1.style.opacity = '1';
      p2.style.left = (groupX + 50) + 'px';
      p2.style.opacity = '1';
      p3.style.left = (groupX + 100) + 'px';
      p3.style.opacity = '1';
      office.style.opacity = '0.7';
      banner.style.opacity = '0';
    }
    // Phase 5: 0.85-0.965 — People fade out as they enter office, banner rises
    else if (p < 0.965) {
      var phase5 = (p - 0.85) / 0.115;
      var fadeOut = 1 - phase5;
      var groupX2 = 700 + phase5 * 100;
      p1.style.left = groupX2 + 'px';
      p1.style.opacity = Math.max(0, fadeOut);
      p2.style.left = (groupX2 + 50) + 'px';
      p2.style.opacity = Math.max(0, fadeOut);
      p3.style.left = (groupX2 + 100) + 'px';
      p3.style.opacity = Math.max(0, fadeOut);
      office.style.opacity = '0.8';
      banner.style.opacity = phase5;
    }
    // Phase 6: 0.965-1.0 — Banner fully visible
    else {
      p1.style.opacity = '0';
      p2.style.opacity = '0';
      p3.style.opacity = '0';
      office.style.opacity = '0.8';
      banner.style.opacity = '1';
    }
  }

  function celebrate() {
    if (banner) banner.style.opacity = '1';
  }

  function reset() {
    if (p1) { p1.style.left = '50px'; p1.style.opacity = '1'; }
    if (p2) { p2.style.left = '150px'; p2.style.opacity = '0'; }
    if (p3) { p3.style.left = '250px'; p3.style.opacity = '0'; }
    if (office) { office.style.opacity = '0'; }
    if (banner) { banner.style.opacity = '0'; }
  }

  /* ---------- hooks ------------------------------------------------------ */

  // Hook into window.fuseApp.apply (when scene loads)
  function setupFuseApplyHook() {
    if (!window.fuseApp || !window.fuseApp.apply) {
      setTimeout(setupFuseApplyHook, 50);
      return;
    }
    var origApply = window.fuseApp.apply;
    window.fuseApp.apply = function (cfg) {
      console.log("[TEAM] window.fuseApp.apply called, cfg.sceneId=", cfg?.sceneId, "expected=team-assembly");
      var result = origApply.call(this, cfg);
      if (cfg && cfg.sceneId === sceneId) {
        var stageEl = document.querySelector('.stage');
        if (stageEl) configure(stageEl);
      }
      return result;
    };
  }
  setupFuseApplyHook();

  // Hook into stage.apply (on every scroll frame)
  function setupStageHook() {
    if (!window.fuseApp || !window.fuseApp.stage || !window.fuseApp.stage.apply) {
      setTimeout(setupStageHook, 50);
      return;
    }

    var origStageApply = window.fuseApp.stage.apply;
    window.fuseApp.stage.apply = function (p) {
      origStageApply.call(this, p);
      if (this.config && this.config.sceneId === sceneId) {
        update(p);
      }
    };
  }

  setupStageHook();
  setupFuseApplyHook();

  /* ---------- export ----------------------------------------------------- */

  global.FUSE.scenes.team = {
    configure: configure,
    update: update,
    celebrate: celebrate,
    reset: reset
  };

})(window);
