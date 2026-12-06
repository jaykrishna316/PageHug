// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-878f4850
/* =========================================================================
   fireworks.js — full-page canvas particle system
   One engine, five looks: sparks, star bursts, confetti, bubbles, glows.
   ========================================================================= */
(function (global) {
  'use strict';

  var TAU = Math.PI * 2;

  var PALETTES = {
    amber: ['#ffd166', '#ffb347', '#ff7a4d', '#ffe9b0', '#ffffff'],
    candy: ['#ff5d8f', '#ff8fab', '#c77dff', '#ffd6e0', '#ffffff'],
    ice: ['#7ae7ff', '#4cc9f0', '#a9e8ff', '#8f7bff', '#ffffff'],
    emerald: ['#7cf5a5', '#3ddc84', '#c6ff9e', '#fff7b0', '#ffffff']
  };

  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(arr) { return arr[(Math.random() * arr.length) | 0]; }

  function starPath(ctx, r) {
    ctx.beginPath();
    for (var i = 0; i < 8; i++) {
      var a = (i / 8) * TAU - Math.PI / 2;
      var rr = i % 2 === 0 ? r : r * 0.34;
      var x = Math.cos(a) * rr;
      var y = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  function createFireworks(canvas) {
    var ctx = canvas.getContext('2d');
    var particles = [];
    var w = 0, h = 0, dpr = 1;
    var raf = null;
    var last = 0;

    function resize() {
      dpr = Math.min(2, global.devicePixelRatio || 1);
      w = canvas.clientWidth || global.innerWidth;
      h = canvas.clientHeight || global.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function add(p) {
      p.px = p.x;
      p.py = p.y;
      p.age = 0;
      p.seed = Math.random() * TAU;
      p.rot = p.rot || 0;
      p.vr = p.vr || 0;
      p.drag = p.drag == null ? 0.982 : p.drag;
      p.grav = p.grav == null ? 0.042 : p.grav;
      particles.push(p);
    }

    function paletteFor(opts) {
      return PALETTES[opts.palette] || PALETTES.amber;
    }

    function burst(x, y, opts) {
      opts = opts || {};
      var palette = paletteFor(opts);
      var base = pick(palette);
      var accent = pick(palette);
      var type = opts.type || 'sphere';
      var power = (opts.power || 1) * (w < 700 ? 0.8 : 1);
      var speed = opts.speed || 4.4;

      if (type === 'confetti') {
        var cCount = opts.count || 80;
        for (var c = 0; c < cCount; c++) {
          var ca = Math.random() * TAU;
          var cs = rand(1.6, 8) * power;
          add({
            kind: 'confetti',
            x: x + rand(-14, 14),
            y: y + rand(-10, 10),
            vx: Math.cos(ca) * cs,
            vy: Math.sin(ca) * cs - rand(0.5, 3),
            life: rand(1600, 2800),
            max: 0,
            size: rand(7, 14),
            color: pick(palette),
            grav: rand(0.07, 0.13),
            drag: 0.992,
            vr: rand(-0.25, 0.25),
            flutter: rand(0.004, 0.012)
          });
        }
        ensureLoop();
        return;
      }

      if (type === 'bubble') {
        var bCount = opts.count || 42;
        for (var b = 0; b < bCount; b++) {
          var ba = Math.random() * TAU;
          var bs = rand(0.4, 2.4) * power;
          var life = rand(2200, 4200);
          add({
            kind: 'bubble',
            x: x + rand(-30, 30),
            y: y + rand(-20, 20),
            vx: Math.cos(ba) * bs,
            vy: Math.sin(ba) * bs - rand(1.1, 3.2),
            life: life,
            max: life,
            size: rand(5, 19),
            color: Math.random() < 0.6 ? '#c9f7ff' : '#7ae7ff',
            grav: -0.012,
            drag: 0.995,
            wobble: rand(0.2, 0.8)
          });
        }
        ensureLoop();
        return;
      }

      if (type === 'star') {
        var sCount = opts.count || 26;
        for (var s = 0; s < sCount; s++) {
          var sa = Math.random() * TAU;
          var ss = rand(1.2, speed) * power;
          var sl = rand(1100, 1900);
          add({
            kind: 'star',
            x: x,
            y: y,
            vx: Math.cos(sa) * ss,
            vy: Math.sin(sa) * ss,
            life: sl,
            max: sl,
            size: rand(4, 11),
            color: pick(palette),
            grav: 0.018,
            drag: 0.976,
            vr: rand(-0.05, 0.05)
          });
        }
        add({ kind: 'glow', x: x, y: y, vx: 0, vy: 0, life: 320, max: 320, size: 16, color: '#ffffff', grav: 0, drag: 0.9 });
        ensureLoop();
        return;
      }

      /* classic firework shell */
      var count = opts.count || 70;
      add({ kind: 'glow', x: x, y: y, vx: 0, vy: 0, life: 280, max: 280, size: 15, color: '#ffffff', grav: 0, drag: 0.9 });

      for (var i = 0; i < count; i++) {
        var angle;
        var radial;
        if (type === 'ring') {
          angle = (i / count) * TAU + rand(-0.03, 0.03);
          radial = rand(0.96, 1.04);
        } else {
          angle = Math.random() * TAU;
          radial = Math.sqrt(Math.random()) * 0.9 + 0.1;
        }
        var willow = type === 'willow';
        var sp = speed * power * radial * rand(0.55, 1.05);
        var life = willow ? rand(1900, 2900) : rand(1000, 1800);
        add({
          kind: 'spark',
          x: x,
          y: y,
          vx: Math.cos(angle) * sp,
          vy: Math.sin(angle) * sp,
          life: life,
          max: life,
          size: willow ? rand(1.6, 2.7) : rand(1.2, 2.4),
          color: Math.random() < 0.76 ? base : accent,
          grav: willow ? 0.026 : 0.042,
          drag: willow ? 0.989 : 0.982
        });
      }

      for (var k = 0; k < count * 0.32; k++) {
        var a2 = Math.random() * TAU;
        var s2 = speed * power * rand(0.2, 0.75);
        var l2 = rand(500, 900);
        add({
          kind: 'spark',
          x: x, y: y,
          vx: Math.cos(a2) * s2,
          vy: Math.sin(a2) * s2,
          life: l2, max: l2,
          size: rand(0.8, 1.4),
          color: '#fff6da',
          grav: 0.05,
          drag: 0.97
        });
      }

      ensureLoop();
    }

    /* confetti falling from the top of the screen */
    function shower(opts) {
      opts = opts || {};
      var palette = paletteFor(opts);
      var count = opts.count || 10;
      for (var i = 0; i < count; i++) {
        add({
          kind: 'confetti',
          x: rand(-20, w + 20),
          y: opts.y == null ? rand(-60, -10) : opts.y,
          vx: rand(-0.7, 0.7),
          vy: rand(0.8, 2.6),
          life: rand(2600, 4200),
          max: 0,
          size: rand(7, 15),
          color: pick(palette),
          grav: rand(0.01, 0.04),
          drag: 0.997,
          vr: rand(-0.2, 0.2),
          flutter: rand(0.006, 0.014)
        });
      }
      ensureLoop();
    }

    function bubbleRise(opts) {
      opts = opts || {};
      var count = opts.count || 6;
      for (var i = 0; i < count; i++) {
        var life = rand(3000, 5600);
        add({
          kind: 'bubble',
          x: rand(0, w),
          y: opts.y == null ? h + rand(4, 40) : opts.y,
          vx: rand(-0.15, 0.15),
          vy: -rand(1.3, 3.4),
          life: life,
          max: life,
          size: rand(5, 20),
          color: Math.random() < 0.6 ? '#c9f7ff' : '#7ae7ff',
          grav: -0.006,
          drag: 0.999,
          wobble: rand(0.2, 0.9)
        });
      }
      ensureLoop();
    }

    function twinkleField(n) {
      for (var i = 0; i < (n || 40); i++) {
        var life = rand(900, 2200);
        add({
          kind: 'twinkle',
          x: rand(0, w),
          y: rand(0, h * 0.78),
          vx: 0,
          vy: rand(0.02, 0.14),
          life: life,
          max: life,
          size: rand(2.6, 6.6),
          color: pick(['#ffffff', '#c9f7ff', '#ffe9b0', '#d8c7ff']),
          grav: 0,
          drag: 1
        });
      }
      ensureLoop();
    }

    function trail(x, y, color) {
      var life = rand(320, 620);
      add({
        x: x + rand(-2, 2),
        y: y + rand(-2, 2),
        vx: rand(-0.5, 0.5),
        vy: rand(0.2, 1.6),
        life: life, max: life,
        size: rand(1, 2.4),
        color: color || pick(['#ffd166', '#ff9a4d', '#ff6b35']),
        grav: 0.03,
        drag: 0.97,
        kind: 'spark'
      });
    }

    function update(dt) {
      var f = Math.min(2.6, dt / 16.667);
      var alive = [];
      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        p.px = p.x;
        p.py = p.y;
        p.vy += p.grav * f;
        p.vx *= Math.pow(p.drag, f);
        p.vy *= Math.pow(p.drag, f);

        if (p.kind === 'confetti') {
          p.vx += Math.sin(p.age * p.flutter + p.seed) * 0.06 * f;
        } else if (p.kind === 'bubble') {
          p.vx += Math.sin(p.age * 0.002 * p.wobble + p.seed) * 0.02 * f;
        }

        p.x += p.vx * f;
        p.y += p.vy * f;
        p.rot += p.vr * f;
        p.life -= dt;
        p.age += dt;
        if (p.life > 0) alive.push(p);
      }
      particles = alive;
    }

    function drawPass(glow) {
      ctx.save();
      ctx.globalCompositeOperation = glow ? 'lighter' : 'source-over';
      ctx.lineCap = 'round';

      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        var isGlow = p.kind === 'glow' || p.kind === 'spark' || p.kind === 'star' || p.kind === 'twinkle';
        if (isGlow !== glow) continue;

        var a = Math.max(0, p.life / p.max);
        var twinkle = 0.72 + 0.28 * Math.sin(p.seed + p.age * 0.028);

        if (p.kind === 'glow') {
          var r = p.size * (0.6 + (1 - a) * 5);
          var g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
          g.addColorStop(0, 'rgba(255,255,255,' + (a * 0.85).toFixed(3) + ')');
          g.addColorStop(0.25, 'rgba(255,230,170,' + (a * 0.45).toFixed(3) + ')');
          g.addColorStop(1, 'rgba(255,150,80,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, TAU);
          ctx.fill();
          continue;
        }

        if (p.kind === 'star' || p.kind === 'twinkle') {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.globalAlpha = a * (p.kind === 'twinkle' ? twinkle : 1);
          ctx.fillStyle = p.color;
          if (p.kind === 'twinkle') {
            ctx.shadowColor = p.color;
            ctx.shadowBlur = 12;
          }
          starPath(ctx, p.size * (p.kind === 'twinkle' ? (0.7 + twinkle * 0.4) : (0.7 + a * 0.4)));
          ctx.fill();
          ctx.restore();
          continue;
        }

        if (p.kind === 'bubble') {
          var wob = Math.sin(p.age * 0.003 * p.wobble + p.seed) * 1.6;
          ctx.globalAlpha = Math.min(1, a * 1.1);
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 1.7;
          ctx.beginPath();
          ctx.arc(p.x + wob, p.y, p.size, 0, TAU);
          ctx.stroke();
          ctx.globalAlpha = a * 0.5;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x + wob - p.size * 0.3, p.y - p.size * 0.32, p.size * 0.22, 0, TAU);
          ctx.fill();
          continue;
        }

        if (p.kind === 'confetti') {
          var squash = 0.35 + Math.abs(Math.cos(p.age * p.flutter * 4 + p.seed)) * 0.65;
          ctx.globalAlpha = a;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.scale(1, squash);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
          ctx.restore();
          continue;
        }

        /* spark */
        ctx.globalAlpha = a * twinkle;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size * (0.35 + a * 0.65);
        ctx.beginPath();
        ctx.moveTo(p.px, p.py);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();

        ctx.globalAlpha = a * 0.2;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 2.4, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }

    function draw() {
      ctx.clearRect(0, 0, w, h);
      drawPass(false);
      drawPass(true);
    }

    function frame(now) {
      var dt = Math.min(50, now - (last || now));
      last = now;
      update(dt);
      draw();
      if (particles.length) {
        raf = requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, w, h);
        raf = null;
        last = 0;
      }
    }

    function ensureLoop() {
      if (raf == null) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    }

    function clear() {
      particles.length = 0;
      if (raf != null) cancelAnimationFrame(raf);
      raf = null;
      last = 0;
      if (w) ctx.clearRect(0, 0, w, h);
    }

    global.addEventListener('resize', function () {
      resize();
    });

    resize();

    return {
      burst: burst,
      shower: shower,
      bubbleRise: bubbleRise,
      twinkleField: twinkleField,
      trail: trail,
      clear: clear,
      resize: resize,
      count: function () { return particles.length; }
    };
  }

  global.FUSE = global.FUSE || {};
  global.FUSE.createFireworks = createFireworks;
  global.FUSE.PALETTES = PALETTES;
})(window);
