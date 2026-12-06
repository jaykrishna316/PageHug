// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-f3f81eb4
/* =========================================================================
   story-kit-schema.js — the "story spec" format, its vocabulary and a validator.

   A story spec is plain JSON describing a short story as a scene script. The
   Story Kit renderer (js/story-kit.js) turns it into a scroll-driven strip, so
   nobody writes canvas code: a model (or a person) only fills in this document.

   Works in the browser (FUSE.StoryKitSchema) and in Node (require()).
   The validator is deliberately chatty: every error says what is wrong, where,
   and what the allowed values are, so a model can repair its own output.
   ========================================================================= */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else { root.FUSE = root.FUSE || {}; root.FUSE.StoryKitSchema = factory(); }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var VOCAB = {
    sky: ['night', 'dusk', 'dawn', 'day', 'storm', 'blood', 'twilight', 'gold'],
    far: ['mountains', 'dunes', 'hills', 'sea', 'snow', 'none'],
    mid: ['city', 'temple', 'fort', 'village', 'forest', 'ruins', 'none'],
    ground: ['stone', 'grass', 'sand', 'snow', 'water', 'lava'],
    props: ['palms', 'pines', 'braziers', 'rocks', 'flags', 'reeds'],
    weather: ['fog', 'embers', 'rain', 'snow', 'fireflies', 'petals', 'dust'],
    birds: ['none', 'birds', 'bats'],
    kind: ['human', 'giant', 'dragon', 'spirit'],
    state: ['hidden', 'idle', 'walk', 'run', 'aim', 'draw', 'attack', 'cast', 'hurt', 'kneel', 'fall', 'dissolve', 'celebrate', 'roar'],
    held: ['none', 'bow', 'sword', 'staff', 'torch', 'spear', 'shield', 'lamp', 'mace', 'chakra'],
    headgear: ['none', 'crown', 'turban', 'hood', 'helmet', 'horns'],
    hair: ['none', 'short', 'bun', 'long'],
    build: ['slim', 'average', 'strong'],
    projectile: ['arrow', 'fireball', 'bolt', 'beam', 'spear', 'chakra', 'orb'],
    event: ['projectile', 'shockwave', 'lightning', 'shake', 'flash', 'burst'],
    finale: ['lamps', 'fireworks', 'petals', 'sunrise', 'stars', 'none'],
    face: ['left', 'right', 'auto']
  };

  /* one-line meaning of each word; the prompt builder prints these so a model picks well */
  var DOC = {
    sky: { night: 'deep night, dark red/blue glow', dusk: 'orange-purple sunset', dawn: 'pink-gold sunrise, hopeful', day: 'bright daylight', storm: 'grey-green thunder sky', blood: 'night under a red moon, menacing', twilight: 'blue-violet calm evening', gold: 'golden hour' },
    far: { mountains: 'jagged far ridges', dunes: 'rolling desert dunes', hills: 'soft green hills', sea: 'horizon sea with waves', snow: 'snowy peaks', none: 'flat horizon' },
    mid: { city: 'domed golden city', temple: 'stepped temple towers with flags', fort: 'crenellated fortress walls', village: 'huts with lit windows and smoke', forest: 'dense tree line', ruins: 'broken columns and arches', none: 'nothing' },
    ground: { stone: 'dark paved road', grass: 'meadow', sand: 'desert sand', snow: 'snow field', water: 'shallow reflective water', lava: 'cracked glowing rock' },
    props: { palms: 'palm trees behind the hero side', pines: 'pine trees', braziers: 'flaming iron bowls along the road', rocks: 'scattered boulders', flags: 'waving pennants on poles', reeds: 'grass reeds that sway' },
    weather: { fog: 'low drifting fog', embers: 'rising sparks', rain: 'rain streaks', snow: 'falling snow', fireflies: 'glowing fireflies', petals: 'drifting petals', dust: 'blowing dust' },
    state: { hidden: 'not in the scene', idle: 'standing, breathing', walk: 'walking (moves when x changes)', run: 'running', aim: 'weapon pointed at the target', draw: 'drawing a bow or winding up (use before a release)', attack: 'strike / swing / throw pose', cast: 'arms raised, glowing power', hurt: 'staggering back, hit', kneel: 'kneeling', fall: 'toppling over and staying down', dissolve: 'burning/fading away until gone', celebrate: 'arms raised in joy', roar: 'arms wide, shouting' },
    held: { none: '', bow: 'bow and arrow', sword: 'sword', staff: 'long staff', torch: 'flaming torch', spear: 'spear', shield: 'round shield', lamp: 'glowing lamp', mace: 'heavy mace', chakra: 'spinning discus' },
    projectile: { arrow: 'a fast arrow', fireball: 'a blazing fireball', bolt: 'a lightning bolt', beam: 'a long light beam', spear: 'a thrown spear', chakra: 'a spinning discus', orb: 'a glowing orb' },
    event: { projectile: 'something flies from one actor to another; arrival makes an impact', shockwave: 'a ring of force spreads from an actor', lightning: 'a lightning flash in the sky', shake: 'the camera shakes', flash: 'the whole screen flashes', burst: 'a puff of sparks at an actor' },
    finale: { lamps: 'rows of oil lamps light up (Diwali)', fireworks: 'fireworks burst over a sunrise', petals: 'a shower of flower petals', sunrise: 'the sun rises, warm light floods in', stars: 'the sky fills with stars', none: 'nothing extra' }
  };

  var DEFAULTS = {
    world: { sky: [{ at: 0, t: 'night' }], far: 'mountains', mid: 'none', midAt: 0.82, ground: 'stone', props: [], weather: [], birds: 'none', moon: true, stars: true, lightning: [] },
    finale: { type: 'lamps', at: 0.965, word: '', note: '' },
    look: { skin: '#d8a070', cloth: '#c8452c', top: '#3b5ea8', accent: '#f0c050', hair: 'none', headgear: 'none', cape: null, held: 'none', build: 'average', scale: 1, glow: null },
    giant: { skin: '#5a3430', cloth: '#7a1828', top: '#40121c', accent: '#e8b650', hair: 'none', headgear: 'crown', cape: '#5a0e1a', held: 'mace', build: 'strong', scale: 1.5, heads: 1, arms: 2, glow: '#ff4a2a' }
  };

  var HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

  function lev(a, b) {
    var m = [], i, j;
    for (i = 0; i <= a.length; i++) m[i] = [i];
    for (j = 0; j <= b.length; j++) m[0][j] = j;
    for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++)
      m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return m[a.length][b.length];
  }
  function suggest(v, list) {
    var best = null, bd = 99;
    list.forEach(function (w) { var d = lev(String(v).toLowerCase(), w); if (d < bd) { bd = d; best = w; } });
    return bd <= 3 ? best : null;
  }
  function isNum(v) { return typeof v === 'number' && isFinite(v); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  function validate(input) {
    var errors = [], warns = [];
    function err(path, msg) { errors.push(path + ': ' + msg); }
    function warn(path, msg) { warns.push(path + ': ' + msg); }
    function oneOf(path, v, list, dflt) {
      if (v == null) return dflt;
      if (list.indexOf(v) >= 0) return v;
      var s = suggest(v, list);
      err(path, JSON.stringify(v) + ' is not allowed. Use one of: ' + list.join(', ') + (s ? '. Did you mean "' + s + '"?' : '.'));
      return dflt;
    }
    function color(path, v, dflt) {
      if (v == null) return dflt;
      if (typeof v === 'string' && HEX.test(v)) return v;
      err(path, JSON.stringify(v) + ' must be a hex colour like "#c8452c".');
      return dflt;
    }
    function num(path, v, lo, hi, dflt) {
      if (v == null) return dflt;
      if (!isNum(v)) { err(path, 'must be a number between ' + lo + ' and ' + hi + '.'); return dflt; }
      if (v < lo || v > hi) { warn(path, v + ' is outside ' + lo + '..' + hi + ' and was clamped.'); return clamp(v, lo, hi); }
      return v;
    }

    var s = {};
    if (!input || typeof input !== 'object' || Array.isArray(input)) return { ok: false, errors: ['The spec must be a JSON object.'], warnings: [], spec: null };

    /* ---- identity ---- */
    s.kit = 1;
    if (input.kit != null && input.kit !== 1) err('kit', 'must be 1.');
    if (typeof input.id !== 'string' || !/^[a-z0-9][a-z0-9-]{1,40}$/.test(input.id)) err('id', 'must be a short kebab-case string like "death-of-evil".');
    s.id = input.id;
    if (typeof input.name !== 'string' || !input.name.trim()) err('name', 'is required (the display title).');
    s.name = (input.name || '').trim();
    s.tagline = typeof input.tagline === 'string' ? input.tagline.slice(0, 140) : '';

    /* ---- finale ---- */
    var f = input.finale || {};
    s.finale = {
      type: oneOf('finale.type', f.type, VOCAB.finale, DEFAULTS.finale.type),
      at: num('finale.at', f.at, 0.6, 0.995, DEFAULTS.finale.at),
      word: typeof f.word === 'string' ? f.word.slice(0, 40) : '',
      note: typeof f.note === 'string' ? f.note.slice(0, 90) : ''
    };
    var FA = s.finale.at;

    /* ---- beats ---- */
    var beats = [];
    if (!Array.isArray(input.beats) || input.beats.length < 3) err('beats', 'needs at least 3 beats (the storyboard). Each: {"from":0,"to":0.2,"caption":"short sentence"}.');
    else {
      if (input.beats.length > 12) warn('beats', 'more than 12 beats makes each one very short; 5 to 9 reads best.');
      input.beats.forEach(function (b, i) {
        var P = 'beats[' + i + ']';
        if (!b || typeof b !== 'object') { err(P, 'must be an object.'); return; }
        var from = num(P + '.from', b.from, 0, 1, null), to = num(P + '.to', b.to, 0, 1, null);
        if (from == null) err(P + '.from', 'is required (scroll position 0..1).');
        if (typeof b.caption !== 'string' || !b.caption.trim()) err(P + '.caption', 'is required (shown while the beat plays).');
        else if (b.caption.length > 70) warn(P + '.caption', 'is ' + b.caption.length + ' characters; keep captions under 70 so they fit one line.');
        beats.push({ id: typeof b.id === 'string' ? b.id : 'beat' + (i + 1), from: from == null ? 0 : from, to: to, caption: (b.caption || '').trim().slice(0, 90) });
      });
      beats.sort(function (a, b) { return a.from - b.from; });
      if (beats.length && beats[0].from > 0.001) err('beats[0].from', 'the first beat must start at 0.');
      for (var bi = 0; bi < beats.length; bi++) {
        var nx = beats[bi + 1];
        if (nx && nx.from <= beats[bi].from + 0.01) err('beats[' + (bi + 1) + '].from', 'must be later than the previous beat (at least 0.01 apart).');
        beats[bi].to = nx ? nx.from : FA;
      }
      if (beats.length && beats[beats.length - 1].from >= FA - 0.02) err('beats', 'the last beat starts at ' + beats[beats.length - 1].from + ' but the finale starts at ' + FA + '. Leave room: the last beat should start before ' + (FA - 0.04).toFixed(2) + '.');
    }
    s.beats = beats;

    /* ---- world ---- */
    var w = input.world || {}, W = {};
    var sky = Array.isArray(w.sky) ? w.sky : (typeof w.sky === 'string' ? [{ at: 0, t: w.sky }] : DEFAULTS.world.sky);
    W.sky = [];
    sky.forEach(function (k, i) {
      var P = 'world.sky[' + i + ']';
      if (!k || typeof k !== 'object') { err(P, 'must be {"at":0,"t":"night"}.'); return; }
      W.sky.push({ at: num(P + '.at', k.at, 0, 1, 0), t: oneOf(P + '.t', k.t, VOCAB.sky, 'night') });
    });
    if (!W.sky.length) W.sky = DEFAULTS.world.sky.slice();
    W.sky.sort(function (a, b) { return a.at - b.at; });
    if (W.sky[0].at > 0) W.sky.unshift({ at: 0, t: W.sky[0].t });
    W.far = oneOf('world.far', w.far, VOCAB.far, DEFAULTS.world.far);
    W.mid = oneOf('world.mid', w.mid, VOCAB.mid, DEFAULTS.world.mid);
    W.midAt = num('world.midAt', w.midAt, 0, 1, DEFAULTS.world.midAt);
    W.ground = oneOf('world.ground', w.ground, VOCAB.ground, DEFAULTS.world.ground);
    W.birds = oneOf('world.birds', w.birds, VOCAB.birds, DEFAULTS.world.birds);
    W.moon = w.moon == null ? true : !!w.moon;
    W.stars = w.stars == null ? true : !!w.stars;
    W.accent = color('world.accent', w.accent, '#e0a43c');
    W.props = []; W.weather = [];
    (Array.isArray(w.props) ? w.props : []).forEach(function (v, i) { var r = oneOf('world.props[' + i + ']', v, VOCAB.props, null); if (r) W.props.push(r); });
    (Array.isArray(w.weather) ? w.weather : []).forEach(function (v, i) { var r = oneOf('world.weather[' + i + ']', v, VOCAB.weather, null); if (r) W.weather.push(r); });
    W.lightning = (Array.isArray(w.lightning) ? w.lightning : []).filter(isNum).map(function (v) { return clamp(v, 0, 1); }).slice(0, 8);
    s.world = W;

    /* ---- actors ---- */
    var actors = [], ids = {};
    if (!Array.isArray(input.actors) || !input.actors.length) err('actors', 'needs at least one actor.');
    else {
      if (input.actors.length > 5) err('actors', 'at most 5 actors fit in a strip.');
      input.actors.slice(0, 5).forEach(function (a, i) {
        var P = 'actors[' + i + ']';
        if (!a || typeof a !== 'object') { err(P, 'must be an object.'); return; }
        var A = { id: String(a.id || ''), name: typeof a.name === 'string' ? a.name : '' };
        if (!/^[a-z][a-z0-9_]{0,20}$/.test(A.id)) err(P + '.id', 'must be a short lowercase id like "rama" (letters, digits, underscore).');
        else if (ids[A.id]) err(P + '.id', '"' + A.id + '" is used twice.');
        ids[A.id] = true;
        A.kind = oneOf(P + '.kind', a.kind, VOCAB.kind, 'human');
        var l = a.look || {}, base = A.kind === 'giant' ? DEFAULTS.giant : DEFAULTS.look, L = {};
        L.skin = color(P + '.look.skin', l.skin, base.skin);
        L.cloth = color(P + '.look.cloth', l.cloth, base.cloth);
        L.top = color(P + '.look.top', l.top, base.top);
        L.accent = color(P + '.look.accent', l.accent, base.accent);
        L.cape = l.cape == null ? base.cape : color(P + '.look.cape', l.cape, null);
        L.glow = l.glow == null ? base.glow : color(P + '.look.glow', l.glow, null);
        L.hair = oneOf(P + '.look.hair', l.hair, VOCAB.hair, base.hair);
        L.headgear = oneOf(P + '.look.headgear', l.headgear, VOCAB.headgear, base.headgear);
        L.held = oneOf(P + '.look.held', l.held, VOCAB.held, base.held);
        L.build = oneOf(P + '.look.build', l.build, VOCAB.build, base.build);
        L.scale = num(P + '.look.scale', l.scale, 0.4, 3, base.scale);
        L.heads = Math.round(num(P + '.look.heads', l.heads, 1, 10, base.heads || 1));
        L.arms = Math.round(num(P + '.look.arms', l.arms, 2, 20, base.arms || 2));
        if (A.kind !== 'giant' && (L.heads > 1 || L.arms > 2)) warn(P + '.look', 'heads/arms above 1/2 only apply to kind "giant".');
        A.look = L;
        var tr = Array.isArray(a.track) ? a.track : [];
        if (!tr.length) err(P + '.track', 'needs keyframes like {"at":0,"x":0.1,"do":"walk"}.');
        A.track = [];
        tr.forEach(function (k, j) {
          var KP = P + '.track[' + j + ']';
          if (!k || typeof k !== 'object') { err(KP, 'must be an object.'); return; }
          var key = { at: num(KP + '.at', k.at, 0, 1, null), x: num(KP + '.x', k.x, -0.2, 1.2, null), do: oneOf(KP + '.do', k.do, VOCAB.state, 'idle'), face: oneOf(KP + '.face', k.face, VOCAB.face, 'auto'), y: num(KP + '.y', k.y, 0, 1, 0) };
          if (key.at == null) err(KP + '.at', 'is required (scroll position 0..1).');
          A.track.push(key);
        });
        A.track.sort(function (p, q) { return (p.at || 0) - (q.at || 0); });
        if (A.track.length) {
          if (A.track[0].at > 0) A.track.unshift({ at: 0, x: A.track[0].x, do: 'hidden', face: 'auto', y: 0 });
          var lastX = null;
          A.track.forEach(function (k) { if (k.x == null) k.x = lastX == null ? 0.5 : lastX; lastX = k.x; });
        }
        actors.push(A);
      });
    }
    s.actors = actors;

    /* ---- camera (optional) ---- */
    s.camera = [];
    (Array.isArray(input.camera) ? input.camera : []).forEach(function (k, i) {
      var P = 'camera[' + i + ']';
      if (!k || typeof k !== 'object') { err(P, 'must be an object.'); return; }
      var focus = k.focus == null ? 'all' : k.focus;
      if (typeof focus === 'string' && focus !== 'all' && !ids[focus]) err(P + '.focus', 'must be "all", an actor id (' + Object.keys(ids).join(', ') + ') or a number 0..1.');
      else if (typeof focus === 'number') focus = clamp(focus, 0, 1);
      s.camera.push({ at: num(P + '.at', k.at, 0, 1, 0), focus: focus, zoom: num(P + '.zoom', k.zoom, 0.6, 2.2, 1) });
    });
    s.camera.sort(function (a, b) { return a.at - b.at; });
    if (!s.camera.length) s.camera = [{ at: 0, focus: 'all', zoom: 1 }];

    /* ---- events ---- */
    s.events = [];
    (Array.isArray(input.events) ? input.events : []).forEach(function (e, i) {
      var P = 'events[' + i + ']';
      if (!e || typeof e !== 'object') { err(P, 'must be an object.'); return; }
      var ev = { type: oneOf(P + '.type', e.type, VOCAB.event, null), at: num(P + '.at', e.at, 0, 1, null) };
      if (ev.at == null) { err(P + '.at', 'is required (scroll position 0..1).'); return; }
      if (!ev.type) return;
      function actorRef(key, required) {
        var v = e[key];
        if (v == null) { if (required) err(P + '.' + key, 'is required (an actor id: ' + Object.keys(ids).join(', ') + ').'); return null; }
        if (typeof v === 'number') return { x: clamp(v, 0, 1) };
        if (!ids[v]) { err(P + '.' + key, JSON.stringify(v) + ' is not an actor id. Known: ' + Object.keys(ids).join(', ') + '.'); return null; }
        return v;
      }
      if (ev.type === 'projectile') {
        ev.from = actorRef('from', true); ev.to = actorRef('to', true);
        ev.style = oneOf(P + '.style', e.style, VOCAB.projectile, 'arrow');
        ev.dur = num(P + '.dur', e.dur, 0.005, 0.2, 0.04);
        ev.color = color(P + '.color', e.color, null);
        ev.hit = e.hit == null ? true : !!e.hit;
      } else if (ev.type === 'shockwave') {
        ev.from = actorRef('from', true); ev.dur = num(P + '.dur', e.dur, 0.01, 0.2, 0.06); ev.color = color(P + '.color', e.color, null);
      } else if (ev.type === 'burst') {
        ev.from = actorRef('from', true); ev.color = color(P + '.color', e.color, null); ev.count = Math.round(num(P + '.count', e.count, 4, 60, 22));
      } else if (ev.type === 'shake') {
        ev.amp = num(P + '.amp', e.amp, 0, 6, 2.5); ev.dur = num(P + '.dur', e.dur, 0.01, 0.2, 0.06);
      } else if (ev.type === 'flash') {
        ev.dur = num(P + '.dur', e.dur, 0.004, 0.1, 0.02); ev.color = color(P + '.color', e.color, '#ffffff');
      } else if (ev.type === 'lightning') {
        ev.x = e.x == null ? null : num(P + '.x', e.x, 0, 1, null);
      }
      s.events.push(ev);
    });
    s.events.sort(function (a, b) { return a.at - b.at; });

    if (errors.length) return { ok: false, errors: errors, warnings: warns, spec: null };
    return { ok: true, errors: [], warnings: warns, spec: s };
  }

  return { VOCAB: VOCAB, DOC: DOC, DEFAULTS: DEFAULTS, validate: validate };
});
