// world.js — seeded world generation, day/night cycle and weather for EMBERFALL.
(function (global) {
  'use strict';

  var WORLD_W = 2400;
  var WORLD_H = 1400;
  var DAY_LENGTH = 90; // seconds per full day/night cycle

  // mulberry32 — small deterministic RNG.
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Cheap deterministic 2D value noise for grass patches.
  function hash2(x, y, seed) {
    var h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 974634211);
    h = (h ^ (h >>> 13)) | 0;
    h = Math.imul(h, 1274126177);
    return (((h ^ (h >>> 16)) >>> 0) / 4294967296);
  }
  function smoothNoise(x, y, seed) {
    var xi = Math.floor(x), yi = Math.floor(y);
    var xf = x - xi, yf = y - yi;
    var s = function (a, b) { return a * a * (3 - 2 * a) * (b - a) + a; };
    var v00 = hash2(xi, yi, seed), v10 = hash2(xi + 1, yi, seed);
    var v01 = hash2(xi, yi + 1, seed), v11 = hash2(xi + 1, yi + 1, seed);
    var u = s(xf, 1) * 0 + (xf * xf * (3 - 2 * xf));
    var v = (yf * yf * (3 - 2 * yf));
    var a = v00 + (v10 - v00) * u;
    var b = v01 + (v11 - v01) * u;
    return a + (b - a) * v;
  }

  function dist(x1, y1, x2, y2) {
    var dx = x2 - x1, dy = y2 - y1;
    return Math.sqrt(dx * dx + dy * dy);
  }

  function makeWorld(seed) {
    var r = rng(seed);
    var world = {
      seed: seed, width: WORLD_W, height: WORLD_H,
      trees: [], rocks: [], bushes: [], fibers: [], flowers: [],
      lake: { x: 1980, y: 330, rx: 260, ry: 150 },
      rabbits: [], wolves: [], fences: [], campfires: [],
      particles: [], floaters: [], clouds: [],
      day: 1, time: 0.30, // 0..1: 0.0 dawn, 0.25 noon, 0.5 dusk, 0.75 midnight
      rain: 0, rainTimer: 40 + r() * 60,
      gatheredTotal: 0, wolvesSlain: 0, craftedTotal: 0,
    };
    var placed = [{ x: 1200, y: 700, r: 120 }]; // keep the spawn clearing open
    function farEnough(x, y, rad) {
      for (var i = 0; i < placed.length; i++) {
        if (dist(x, y, placed[i].x, placed[i].y) < rad + placed[i].r) return false;
      }
      return true;
    }
    function scatter(n, minR, maxR) {
      var out = [];
      var tries = 0;
      while (out.length < n && tries < n * 40) {
        tries++;
        var x = 90 + r() * (WORLD_W - 180);
        var y = 90 + r() * (WORLD_H - 180);
        if (!farEnough(x, y, minR)) continue;
        // Keep out of the lake ellipse.
        var lx = (x - world.lake.x) / world.lake.rx;
        var ly = (y - world.lake.y) / world.lake.ry;
        if (lx * lx + ly * ly < 1.25) continue;
        out.push({ x: x, y: y });
        placed.push({ x: x, y: y, r: maxR });
      }
      return out;
    }
    var i;
    var treeSpots = scatter(30, 46, 30);
    for (i = 0; i < treeSpots.length; i++) {
      world.trees.push({ x: treeSpots[i].x, y: treeSpots[i].y, hp: 3, maxHp: 3, kind: r() < 0.55 ? 'pine' : 'oak', sway: r() * 6.28 });
    }
    var rockSpots = scatter(13, 40, 26);
    for (i = 0; i < rockSpots.length; i++) {
      world.rocks.push({ x: rockSpots[i].x, y: rockSpots[i].y, hp: 3, maxHp: 3, size: 18 + r() * 14 });
    }
    var bushSpots = scatter(11, 36, 22);
    for (i = 0; i < bushSpots.length; i++) {
      world.bushes.push({ x: bushSpots[i].x, y: bushSpots[i].y, berries: 2, maxBerries: 2, regrow: 0 });
    }
    var fiberSpots = scatter(9, 30, 16);
    for (i = 0; i < fiberSpots.length; i++) {
      world.fibers.push({ x: fiberSpots[i].x, y: fiberSpots[i].y, hp: 1 });
    }
    for (i = 0; i < 90; i++) {
      world.flowers.push({ x: 60 + r() * (WORLD_W - 120), y: 60 + r() * (WORLD_H - 120), c: ['#e86a8a', '#f2d06b', '#ffffff', '#c98ae6'][Math.floor(r() * 4)], ph: r() * 6.28 });
    }
    for (i = 0; i < 7; i++) {
      world.clouds.push({ x: r() * WORLD_W, y: 40 + r() * 300, s: 60 + r() * 90, v: 6 + r() * 10 });
    }
    return world;
  }

  // time: 0..1. Returns { isNight, darkness 0..1, sunAngle, label }.
  function daylight(time) {
    var sun = Math.sin(time * Math.PI * 2 - Math.PI * 0.5); // 1 at noon, -1 at midnight
    var isNight = time > 0.52 && time < 0.96;
    var darkness = 0;
    if (time >= 0.52 && time < 0.62) darkness = (time - 0.52) / 0.10 * 0.85;
    else if (time >= 0.62 && time < 0.90) darkness = 0.85;
    else if (time >= 0.90 && time < 0.98) darkness = 0.85 * (1 - (time - 0.90) / 0.08);
    var hour = Math.floor(((time * 24 + 6) % 24));
    var min = Math.floor((((time * 24 + 6) % 1)) * 60);
    var label = (hour < 10 ? '0' : '') + hour + ':' + (min < 10 ? '0' : '') + min;
    return { isNight: isNight, darkness: darkness, sun: sun, label: label };
  }

  function updateWorld(world, dt) {
    world.time += dt / DAY_LENGTH;
    if (world.time >= 1) {
      world.time -= 1;
      world.day += 1;
    }
    // Weather: occasional rain, more likely at night.
    world.rainTimer -= dt;
    if (world.rainTimer <= 0) {
      var dl = daylight(world.time);
      if (world.rain > 0) { world.rain = 0; world.rainTimer = 50 + Math.random() * 90; }
      else if (Math.random() < (dl.isNight ? 0.45 : 0.25)) { world.rain = 1; world.rainTimer = 14 + Math.random() * 14; }
      else world.rainTimer = 30 + Math.random() * 60;
    }
    for (var i = 0; i < world.clouds.length; i++) {
      var c = world.clouds[i];
      c.x += c.v * dt;
      if (c.x - c.s > world.width) c.x = -c.s;
    }
    // Berry bushes regrow (faster in rain).
    for (var j = 0; j < world.bushes.length; j++) {
      var b = world.bushes[j];
      if (b.berries < b.maxBerries) {
        b.regrow += dt * (world.rain > 0 ? 2 : 1);
        if (b.regrow > 25) { b.berries++; b.regrow = 0; }
      }
    }
    // Campfire fuel burns down.
    for (var k = world.campfires.length - 1; k >= 0; k--) {
      var f = world.campfires[k];
      f.fuel -= dt;
      if (Math.random() < dt * 6) {
        world.particles.push({ x: f.x + (Math.random() - 0.5) * 16, y: f.y - 10, vx: (Math.random() - 0.5) * 8, vy: -22 - Math.random() * 14, life: 1.2, max: 1.2, kind: 'smoke', size: 3 + Math.random() * 3 });
      }
      if (f.fuel <= 0) world.campfires.splice(k, 1);
    }
    // Particles.
    for (var p = world.particles.length - 1; p >= 0; p--) {
      var pt = world.particles[p];
      pt.life -= dt;
      pt.x += pt.vx * dt; pt.y += pt.vy * dt;
      if (pt.life <= 0) world.particles.splice(p, 1);
    }
    for (var q = world.floaters.length - 1; q >= 0; q--) {
      var fl = world.floaters[q];
      fl.life -= dt; fl.y -= 26 * dt;
      if (fl.life <= 0) world.floaters.splice(q, 1);
    }
  }

  function addFloater(world, x, y, text, color) {
    world.floaters.push({ x: x, y: y, text: text, color: color || '#ffffff', life: 1.1, max: 1.1 });
  }
  function burst(world, x, y, kind, n) {
    for (var i = 0; i < (n || 8); i++) {
      var a = Math.random() * 6.28, sp = 30 + Math.random() * 70;
      world.particles.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 20, life: 0.5 + Math.random() * 0.4, max: 0.9, kind: kind, size: 2 + Math.random() * 3 });
    }
  }

  global.EmberWorld = {
    WORLD_W: WORLD_W, WORLD_H: WORLD_H, DAY_LENGTH: DAY_LENGTH,
    rng: rng, makeWorld: makeWorld, daylight: daylight,
    updateWorld: updateWorld, addFloater: addFloater, burst: burst,
    smoothNoise: smoothNoise, dist: dist,
  };
})(typeof window !== 'undefined' ? window : this);
