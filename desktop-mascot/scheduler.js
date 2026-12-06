// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-47abfcc0
/* =========================================================================
   scheduler.js — decides *when* a reminder fires. Pure logic, no Electron,
   so it can be tested on its own (node scheduler.test.js).
   ========================================================================= */
'use strict';

function minutesOf(hhmm) {
  var p = String(hhmm).split(':');
  return (+p[0]) * 60 + (+p[1]);
}

function createScheduler(opts) {
  var now = opts.now || Date.now;
  var state = opts.state || {};
  state.next = state.next || {};
  state.sig = state.sig || {};
  state.snoozeUntil = state.snoozeUntil || 0;
  state.paused = !!state.paused;
  var getConfig = opts.getConfig;
  var onFire = opts.onFire;
  var canFire = opts.canFire || function () { return true; };
  var save = opts.save || function () {};

  function inActiveHours(ts) {
    var ah = getConfig().behavior.activeHours;
    if (!ah || !ah.enabled) return true;
    var d = new Date(ts);
    var m = d.getHours() * 60 + d.getMinutes();
    var from = minutesOf(ah.from), to = minutesOf(ah.to);
    return from <= to ? (m >= from && m < to) : (m >= from || m < to);
  }

  /* make sure every enabled reminder has a sensible next time */
  function sync() {
    var cfg = getConfig();
    var t = now();
    var live = {};
    cfg.reminders.forEach(function (r, i) {
      live[r.id] = true;
      var sig = r.everyMinutes + ':' + r.firstDelayMinutes;
      if (state.sig[r.id] !== sig || typeof state.next[r.id] !== 'number') {
        state.sig[r.id] = sig;
        state.next[r.id] = t + Math.max(0.2, r.firstDelayMinutes) * 60000 + i * 20000;
      } else if (state.next[r.id] < t - 60000) {
        /* the app was closed while this was due: do not fire a pile-up */
        state.next[r.id] = t + 20000 + i * 20000;
      }
    });
    Object.keys(state.next).forEach(function (id) {
      if (!live[id]) { delete state.next[id]; delete state.sig[id]; }
    });
    save(state);
  }

  function tick() {
    if (state.paused) return null;
    var t = now();
    if (t < state.snoozeUntil) return null;
    if (!inActiveHours(t)) return null;
    if (!canFire()) return null;
    var due = getConfig().reminders
      .filter(function (r) { return r.enabled && state.next[r.id] <= t; })
      .sort(function (a, b) { return state.next[a.id] - state.next[b.id]; });
    if (!due.length) return null;
    var r = due[0];
    state.next[r.id] = t + r.everyMinutes * 60000;
    save(state);
    onFire(r);
    return r;
  }

  return {
    state: state,
    sync: sync,
    tick: tick,
    inActiveHours: inActiveHours,
    pause: function (v) { state.paused = !!v; save(state); },
    snoozeAll: function (ms) { state.snoozeUntil = now() + ms; save(state); },
    snoozeOne: function (id, ms) { state.next[id] = now() + ms; save(state); },
    clearSnooze: function () { state.snoozeUntil = 0; save(state); },
    nextDue: function () {
      var ids = Object.keys(state.next);
      var best = null;
      ids.forEach(function (id) { if (best === null || state.next[id] < best) best = state.next[id]; });
      return best;
    }
  };
}

module.exports = { createScheduler: createScheduler };
