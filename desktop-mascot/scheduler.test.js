'use strict';
// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-2c658326
var assert = require('assert');
var core = require('./renderer/mascot-core.js');
var S = require('./scheduler.js');

var t = new Date(2026, 0, 5, 10, 0, 0).getTime();
var clock = function () { return t; };
var fired = [];
var cfg = core.normalizeConfig({
  behavior: { activeHours: { enabled: true, from: '09:00', to: '17:00' } },
  reminders: [
    { id: 'a', title: 'A', everyMinutes: 60, firstDelayMinutes: 1 },
    { id: 'b', title: 'B', everyMinutes: 20, firstDelayMinutes: 5 },
    { id: 'c', title: 'C', enabled: false, everyMinutes: 5, firstDelayMinutes: 0 }
  ]
});
var sch = S.createScheduler({ now: clock, getConfig: function () { return cfg; }, onFire: function (r) { fired.push(r.id); } });
sch.sync();

assert.strictEqual(sch.tick(), null, 'nothing due at t0');
t += 61 * 1000; assert.strictEqual(sch.tick().id, 'a', 'a fires after 1 min');
assert.strictEqual(sch.tick(), null, 'b not yet');
t += 5 * 60000; assert.strictEqual(sch.tick().id, 'b', 'b fires after 5 min');
t += 20 * 60000; assert.strictEqual(sch.tick().id, 'b', 'b repeats every 20');
assert.deepStrictEqual(fired, ['a', 'b', 'b']);

/* disabled reminders never fire */
t += 600 * 60000; /* far later: 20:00 is outside active hours */
assert.strictEqual(sch.tick(), null, 'outside active hours');

/* snooze + pause */
t = new Date(2026, 0, 6, 10, 0, 0).getTime();
sch.sync();
sch.snoozeAll(30 * 60000);
t += 15 * 60000; assert.strictEqual(sch.tick(), null, 'snoozed');
t += 20 * 60000; assert.ok(sch.tick(), 'after snooze fires again');
sch.pause(true); t += 999 * 60000; assert.strictEqual(sch.tick(), null, 'paused');

/* config change resets timing */
sch.pause(false);
var before = sch.state.next.a;
cfg = core.normalizeConfig({ reminders: [{ id: 'a', everyMinutes: 5, firstDelayMinutes: 2 }] });
sch.sync();
assert.notStrictEqual(sch.state.next.a, before, 'signature change reschedules');
assert.ok(!('b' in sch.state.next), 'removed reminder dropped');

/* canFire gate (a bubble is showing) */
var gate = false;
var s2 = S.createScheduler({ now: clock, getConfig: function () { return cfg; }, canFire: function () { return gate; }, onFire: function () {} });
s2.sync(); t += 10 * 60000;
assert.strictEqual(s2.tick(), null, 'gated');
gate = true; assert.ok(s2.tick(), 'ungated fires');

/* overnight window */
var cfg3 = core.normalizeConfig({ behavior: { activeHours: { enabled: true, from: '22:00', to: '06:00' } } });
var s3 = S.createScheduler({ now: clock, getConfig: function () { return cfg3; }, onFire: function () {} });
assert.ok(s3.inActiveHours(new Date(2026, 0, 6, 23, 0).getTime()));
assert.ok(!s3.inActiveHours(new Date(2026, 0, 6, 12, 0).getTime()));
console.log('scheduler: all checks passed');
