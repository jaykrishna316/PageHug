// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-f2dbd37e
/* =========================================================================
   scenes.js — the scene catalogue
   A scene is data: backdrop + hero + prop + action + timings + finale.
   Add a new entry here and it appears in the gallery and the builder.
   ========================================================================= */
(function (global) {
  'use strict';

  var STORE_KEY = 'fuse.customScenes.v1';

  /* props are made of one base actor (and an optional top actor that launches) */
  var PROPS = {
    'bottle-rocket': {
      label: 'Bottle rocket',
      base: 'bottle',
      top: 'rocket',
      scale: 1,
      widthRatio: 0.64,
      topScale: 0.72,
      topOffset: 0.74,
      anchor: { x: 0.22, y: 0.56 },
      action: 'fuse',
      launch: true,
      copy: { run: 'Run, kid, run', action: 'Lighting the fuse', warn: 'Get back!', launch: 'Liftoff' }
    },
    cake: {
      label: 'Birthday cake',
      base: 'cake',
      scale: 1.05,
      widthRatio: 1.18,
      anchor: { x: 0.5, y: 0.2 },
      action: 'candles',
      launch: false,
      flames: [
        { x: 0.275, y: 0.15 }, { x: 0.39, y: 0.11 }, { x: 0.5, y: 0.09 },
        { x: 0.61, y: 0.11 }, { x: 0.725, y: 0.15 }
      ],
      copy: { run: 'Make a wish', action: 'Lighting the candles', warn: 'Almost there', launch: 'Hooray!' }
    },
    portal: {
      label: 'Portal',
      base: 'portal',
      scale: 1.12,
      widthRatio: 0.61,
      anchor: { x: 0.5, y: 0.52 },
      action: 'charge',
      launch: false,
      copy: { run: 'Find the spark', action: 'Charging it up', warn: 'Stand back', launch: 'Lights on!' }
    },
    chest: {
      label: 'Treasure chest',
      base: 'chest',
      scale: 0.92,
      widthRatio: 1.38,
      anchor: { x: 0.5, y: 0.4 },
      action: 'charge',
      launch: false,
      copy: { run: 'Dive, kid, dive', action: 'Opening the chest', warn: 'Hold your breath', launch: 'Glub glub' }
    },
    none: {
      label: 'No prop',
      base: 'spark',
      scale: 1,
      widthRatio: 0.73,
      anchor: { x: 0.5, y: 0.45 },
      action: 'charge',
      launch: false,
      copy: { run: 'Here we go', action: 'Charging up', warn: 'Stand back', launch: 'Ta-da!' }
    }
  };

  var BACKDROPS = {
    yard: { label: 'Backyard', hue: '#ffb347', accent: '#6b4cff' },
    party: { label: 'Party room', hue: '#ff8fab', accent: '#ffd166' },
    city: { label: 'City dusk', hue: '#8f7bff', accent: '#4cc9f0' },
    sea: { label: 'Deep sea', hue: '#4cc9f0', accent: '#7cf5a5' },
    space: { label: 'Deep space', hue: '#a98bff', accent: '#7ae7ff' }
  };

  var SCENES = [
    {
      id: 'rocket',
      name: 'Bottle Rocket',
      blurb: 'One kid, one soda bottle and one very short fuse.',
      backdrop: 'yard',
      prop: 'bottle-rocket',
      propX: 0.72,
      hero: { kind: 'kid' },
      action: 'fuse',
      finale: { type: 'fireworks', palette: 'amber', word: 'BOOM' },
      timing: { lightStart: 0.58, fuseBurn: 0.78, finaleAt: 0.965 }
    },
    {
      id: 'birthday',
      name: 'Birthday Cake',
      blurb: 'Five candles, one wish, a room full of confetti.',
      backdrop: 'party',
      prop: 'cake',
      propX: 0.69,
      hero: { kind: 'kid' },
      action: 'candles',
      finale: { type: 'confetti', palette: 'candy', word: 'YAY!' },
      timing: { lightStart: 0.55, fuseBurn: 0.79, finaleAt: 0.965 }
    },
    {
      id: 'portal',
      name: 'City Lights',
      blurb: 'Charge the old portal and wake up the whole skyline.',
      backdrop: 'city',
      prop: 'portal',
      propX: 0.74,
      hero: { kind: 'kid' },
      action: 'charge',
      finale: { type: 'fireworks', palette: 'ice', word: 'SPARK' },
      timing: { lightStart: 0.57, fuseBurn: 0.79, finaleAt: 0.965 }
    },
    {
      id: 'sea',
      name: 'Deep Sea',
      blurb: 'Something is glowing down there. Better go and open it.',
      backdrop: 'sea',
      prop: 'chest',
      propX: 0.73,
      hero: { kind: 'kid' },
      action: 'charge',
      finale: { type: 'bubbles', palette: 'ice', word: 'GLUB' },
      timing: { lightStart: 0.57, fuseBurn: 0.8, finaleAt: 0.965 }
    },
    {
      id: 'roadtrip',
      name: 'Road Trip',
      blurb: 'A tiny car, a long road and a city waiting to light up.',
      backdrop: 'city',
      prop: 'none',
      propX: 0.76,
      hero: { kind: 'car', scale: 1.1 },
      action: 'charge',
      finale: { type: 'stars', palette: 'amber', word: 'VROOM' },
      timing: { lightStart: 0.56, fuseBurn: 0.8, finaleAt: 0.965 }
    },
    {
      id: 'stargaze',
      name: 'Star Wish',
      blurb: 'No prop, no problem. Just a kid, a hill and a sky full of stars.',
      backdrop: 'space',
      prop: 'none',
      propX: 0.72,
      hero: { kind: 'kid' },
      action: 'charge',
      finale: { type: 'stars', palette: 'ice', word: 'WISH' },
      timing: { lightStart: 0.55, fuseBurn: 0.78, finaleAt: 0.965 }
    }
  ];

  var HERO_RUN = {
    kid: 'Run, kid, run',
    car: 'Hit the road',
    emoji: 'Off we go',
    image: 'Off we go'
  };

  /* generic labels for custom scenes */
  function copyFor(config) {
    if (config.copy) return config.copy;
    var hero = config.character && config.character.kind;
    var action = config.action;
    var act = action === 'candles' ? 'Lighting the candles'
      : action === 'charge' ? 'Charging it up'
      : action === 'kick' ? 'Winding up a kick'
      : action === 'open' ? 'Unwrapping…'
      : action === 'pull' ? 'Pulling the plug'
      : 'Lighting the fuse';
    return {
      run: HERO_RUN[hero] || 'Run, kid, run',
      action: act,
      warn: 'Stand back',
      launch: 'Here we go!'
    };
  }

  function get(id) {
    for (var i = 0; i < SCENES.length; i++) if (SCENES[i].id === id) return SCENES[i];
    return null;
  }

  function sceneToConfig(scene) {
    var prop = PROPS[scene.prop] || PROPS['bottle-rocket'];
    return {
      sceneId: scene.id,
      sceneName: scene.name,
      backdrop: scene.backdrop,
      prop: scene.prop,
      propX: scene.propX,
      character: {
        kind: scene.hero.kind,
        emoji: scene.hero.emoji || '🧒',
        src: scene.hero.src || '',
        scale: scene.hero.scale || 1,
        flip: !!scene.hero.flip
      },
      action: scene.action,
      chapters: scene.chapters ? JSON.parse(JSON.stringify(scene.chapters)) : [],
      journey: scene.journey ? JSON.parse(JSON.stringify(scene.journey)) : null,
      copy: copyFor({ character: scene.hero, action: scene.action, copy: prop.copy }),
      timing: {
        lightStart: scene.timing.lightStart,
        fuseBurn: scene.timing.fuseBurn,
        finaleAt: scene.timing.finaleAt
      },
      finale: {
        type: scene.finale.type,
        palette: scene.finale.palette,
        word: scene.finale.word,
        shells: scene.finale.shells || 9,
        note: scene.finale.note || '',
        style: scene.finale.style || '',
        shake: scene.finale.shake !== false
      }
    };
  }

  /* ---------- custom scene storage ------------------------------------ */

  function loadCustom() {
    try {
      var raw = global.localStorage.getItem(STORE_KEY);
      var list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (e) {
      return [];
    }
  }

  function saveCustom(list) {
    try {
      global.localStorage.setItem(STORE_KEY, JSON.stringify(list));
      return true;
    } catch (e) {
      return false;
    }
  }

  global.FUSE = global.FUSE || {};
  global.FUSE.scenes = SCENES;
  global.FUSE.propDefs = PROPS;
  global.FUSE.backdropDefs = BACKDROPS;
  global.FUSE.getScene = get;
  global.FUSE.copyFor = copyFor;
  global.FUSE.sceneToConfig = sceneToConfig;
  global.FUSE.store = {
    key: STORE_KEY,
    load: loadCustom,
    save: saveCustom
  };
})(window);
