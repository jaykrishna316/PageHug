// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-87a50919
/* =========================================================================
   story-career-schema.js — the "career timeline" config format and its validator.

   A timeline is a person walking through the stages of their life or career while the
   page scrolls. You give it dates; it does the rest. No drawing, no coding.

   {
     "career": 1,
     "id": "my-journey",                 kebab-case
     "name": "My Journey",
     "tagline": "optional one-liner",
     "person": { "name": "Alex", "skin": "#d8a070", "hair": "short|long|bun|none", "shirt": "#3b5ea8" },
     "scale": "time" | "even",           "time": longer stages get more scroll (default)
     "end": "present" | "2031",          where the last stage stops ("present" = today)
     "milestones": [
       { "kind": "born",    "from": "1995-04", "label": "Born", "place": "Austin, TX" },
       { "kind": "school",  "from": "2009", "to": "2013", "label": "High school", "org": "Lincoln High" },
       { "kind": "college", "from": "2013", "to": "2017", "label": "B.S. Biology", "org": "State University" },
       { "kind": "job",     "from": "2017", "to": "2020", "label": "Analyst", "org": "Acme Corp" },
       { "kind": "job",     "from": "2020", "to": "present", "label": "Senior Manager", "org": "Globex" }
     ],
     "finale": { "type": "fireworks|confetti|stars|sunrise|none", "word": "Today", "note": "and still going" }
   }

   Dates are "YYYY" or "YYYY-MM". "to" is optional (a stage runs until the next one starts)
   and can be "present". Kinds: born, school, college, job, promo, move, award, family, custom.
   ========================================================================= */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.FUSE = root.FUSE || {}; root.FUSE.CareerSchema = api; }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var KINDS = {
    born: 'a birth: a little house, balloons, a nursery window',
    school: 'school years: a schoolhouse with a bell and flag',
    college: 'college or university: a columned hall; a graduation cap is tossed at the end',
    job: 'a job: an office building (each employer gets its own colour)',
    promo: 'a promotion or new role: a podium and steps',
    move: 'a move to a new place: a road sign and a suitcase',
    award: 'an award or achievement: a trophy on a stand',
    family: 'a family milestone: a cosy house with a heart sign',
    custom: 'anything else: a small flag on a hill'
  };
  var FINALES = ['fireworks', 'confetti', 'stars', 'sunrise', 'none'];
  var HAIR = ['short', 'long', 'bun', 'none'];

  function parseDate(s) {
    if (typeof s === 'number') return s;
    if (typeof s !== 'string') return null;
    s = s.trim().toLowerCase();
    if (s === 'present' || s === 'now' || s === 'today') { var d = new Date(); return d.getFullYear() + d.getMonth() / 12; }
    var m = /^(\d{4})(?:-(\d{1,2}))?$/.exec(s);
    if (!m) return null;
    var mo = m[2] ? +m[2] : 1;
    if (mo < 1 || mo > 12) return null;
    return +m[1] + (mo - 1) / 12;
  }
  function didYouMean(w, list) {
    var best = null, bd = 99;
    list.forEach(function (c) {
      var a = String(w).toLowerCase(), b = c, dp = [], i, j;
      for (i = 0; i <= a.length; i++) { dp[i] = [i]; }
      for (j = 1; j <= b.length; j++) dp[0][j] = j;
      for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++) dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (dp[a.length][b.length] < bd) { bd = dp[a.length][b.length]; best = c; }
    });
    return bd <= 3 ? best : null;
  }
  function fmt(t) { var y = Math.floor(t + 1e-6), m = Math.round((t - y) * 12); if (m >= 12) { y++; m = 0; } return y + '-' + (m < 9 ? '0' : '') + (m + 1); }

  function validate(input) {
    var errors = [], warnings = [], out = {};
    function err(p, m) { errors.push(p + ': ' + m); }
    function warn(p, m) { warnings.push(p + ': ' + m); }
    if (!input || typeof input !== 'object' || Array.isArray(input)) return { ok: false, errors: ['The file must be a JSON object { "career": 1, "id": ..., "milestones": [...] }.'], warnings: [], spec: null };
    if (typeof input.id !== 'string' || !/^[a-z0-9][a-z0-9-]{1,40}$/.test(input.id)) err('id', 'must be a short kebab-case string like "my-journey".');
    out.career = 1; out.id = input.id;
    out.name = typeof input.name === 'string' && input.name.trim() ? input.name.trim().slice(0, 60) : (input.id || 'My Journey');
    out.tagline = typeof input.tagline === 'string' ? input.tagline.slice(0, 160) : '';
    var pr = input.person || {}, ph = pr.hair == null ? 'short' : pr.hair;
    if (HAIR.indexOf(ph) < 0) { err('person.hair', '"' + ph + '" is not allowed. Use one of: ' + HAIR.join(', ') + (didYouMean(ph, HAIR) ? ' (did you mean "' + didYouMean(ph, HAIR) + '"?)' : '') + '.'); ph = 'short'; }
    function col(p, v, d) { if (v == null) return d; if (typeof v === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v)) return v; err(p, 'must be a hex colour like "#3b5ea8".'); return d; }
    out.person = { name: typeof pr.name === 'string' ? pr.name.slice(0, 30) : '', skin: col('person.skin', pr.skin, '#d8a070'), hair: ph, hairColor: col('person.hairColor', pr.hairColor, '#2a1a12'), shirt: col('person.shirt', pr.shirt, '#3b5ea8') };
    out.scale = input.scale == null ? 'time' : input.scale;
    if (out.scale !== 'time' && out.scale !== 'even') { err('scale', 'must be "time" or "even".'); out.scale = 'time'; }
    var ms = Array.isArray(input.milestones) ? input.milestones : null;
    if (!ms || !ms.length) { err('milestones', 'needs at least one stage, e.g. { "kind": "born", "from": "1995-04", "label": "Born" }.'); return { ok: false, errors: errors, warnings: warnings, spec: null }; }
    if (ms.length > 14) warn('milestones', 'more than 14 stages get cramped in a thin strip. Consider merging some.');
    var list = [], kindNames = Object.keys(KINDS);
    ms.forEach(function (m, i) {
      var P = 'milestones[' + i + ']';
      if (!m || typeof m !== 'object') { err(P, 'must be an object.'); return; }
      var kind = m.kind == null ? 'custom' : m.kind;
      if (!KINDS[kind]) { err(P + '.kind', '"' + kind + '" is not allowed. Use one of: ' + kindNames.join(', ') + (didYouMean(kind, kindNames) ? ' (did you mean "' + didYouMean(kind, kindNames) + '"?)' : '') + '.'); kind = 'custom'; }
      var f = parseDate(m.from);
      if (f == null) { err(P + '.from', 'needs a date like "2013" or "2013-08" (got ' + JSON.stringify(m.from) + ').'); return; }
      var t = null;
      if (m.to != null) { t = parseDate(m.to); if (t == null) { err(P + '.to', 'needs a date like "2017", "2017-05" or "present" (got ' + JSON.stringify(m.to) + ').'); return; } if (t < f) { err(P + '.to', 'ends before it starts (' + fmt(t) + ' < ' + fmt(f) + ').'); return; } }
      var label = typeof m.label === 'string' && m.label.trim() ? m.label.trim().slice(0, 48) : kind.charAt(0).toUpperCase() + kind.slice(1);
      if (typeof m.label === 'string' && m.label.length > 48) warn(P + '.label', 'was shortened to 48 characters.');
      list.push({ kind: kind, from: f, to: t, fromRaw: String(m.from), toRaw: m.to == null ? null : String(m.to), label: label, org: typeof m.org === 'string' ? m.org.trim().slice(0, 28) : '', place: typeof m.place === 'string' ? m.place.trim().slice(0, 40) : '', note: typeof m.note === 'string' ? m.note.slice(0, 120) : '' });
    });
    if (errors.length) return { ok: false, errors: errors, warnings: warnings, spec: null };
    for (var i = 1; i < list.length; i++) if (list[i].from < list[i - 1].from) { err('milestones[' + i + '].from', 'is earlier than the stage before it (' + fmt(list[i].from) + ' < ' + fmt(list[i - 1].from) + '). List stages in date order.'); }
    if (errors.length) return { ok: false, errors: errors, warnings: warnings, spec: null };
    for (i = 1; i < list.length; i++) {
      var prev = list[i - 1];
      if (prev.to != null && prev.to > list[i].from + 1e-6) warn('milestones[' + (i - 1) + ']', 'overlaps the next stage; the story moves on when the next one starts.');
    }
    var endRaw = input.end == null ? null : input.end, endT = endRaw == null ? null : parseDate(endRaw);
    if (endRaw != null && endT == null) { err('end', 'needs a date like "present" or "2031".'); return { ok: false, errors: errors, warnings: warnings, spec: null }; }
    var last = list[list.length - 1], lastEnd = endT != null ? endT : (last.to != null ? last.to : Math.max(last.from + 1, parseDate('present')));
    if (lastEnd <= last.from) lastEnd = last.from + 1;
    out.milestones = list; out.end = lastEnd; out.endRaw = endRaw == null ? (last.toRaw || 'present') : String(endRaw);
    var fi = input.finale || {};
    var ft = fi.type == null ? 'fireworks' : fi.type;
    if (FINALES.indexOf(ft) < 0) { err('finale.type', '"' + ft + '" is not allowed. Use one of: ' + FINALES.join(', ') + '.'); ft = 'fireworks'; }
    out.finale = { type: ft, at: 0.955, word: typeof fi.word === 'string' ? fi.word.slice(0, 40) : 'Today', note: typeof fi.note === 'string' ? fi.note.slice(0, 80) : (out.name || '') };
    if (list[0].kind !== 'born') warn('milestones[0]', 'the story is nicest when it starts with a "born" stage (it shows the person small and grows them up).');
    return { ok: errors.length === 0, errors: errors, warnings: warnings, spec: errors.length ? null : out };
  }

  var STARTER = {
    career: 1, id: 'my-journey', name: 'My Journey', tagline: 'From the first day to today.',
    person: { name: 'Alex', hair: 'short', skin: '#d8a070', shirt: '#3b5ea8' },
    scale: 'time',
    milestones: [
      { kind: 'born', from: '1995-04', label: 'Born', place: 'Your hometown' },
      { kind: 'school', from: '2000', to: '2013', label: 'School years', org: 'Your school' },
      { kind: 'college', from: '2013', to: '2017', label: 'Your degree', org: 'Your university' },
      { kind: 'job', from: '2017', to: '2020', label: 'First job', org: 'First employer' },
      { kind: 'job', from: '2020', to: '2024', label: 'Next role', org: 'Second employer' },
      { kind: 'promo', from: '2024', to: 'present', label: 'Where I am now', org: 'Current employer' }
    ],
    finale: { type: 'fireworks', word: 'Today', note: 'and the best is next' }
  };

  return { KINDS: KINDS, FINALES: FINALES, HAIR: HAIR, parseDate: parseDate, validate: validate, STARTER: STARTER, fmt: fmt };
});
