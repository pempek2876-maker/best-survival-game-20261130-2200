// shots.js — deterministic screenshot scenes for EMBERFALL.
// ?shot=day|night|build|threat freezes a staged, seeded scene so the
// screenshots are real renders of the game's own code, stable every run.
(function (global) {
  'use strict';

  var W = global.EmberWorld;
  var E = global.EmberEntities;

  function params() {
    var q = {};
    var s = window.location.search.replace(/^\?/, '');
    if (!s) return q;
    var parts = s.split('&');
    for (var i = 0; i < parts.length; i++) {
      var kv = parts[i].split('=');
      q[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || '');
    }
    return q;
  }

  function nearTrees(G, n) {
    // Move the player next to a tree so the chop reads on screen.
    var p = G.player;
    var best = null, bestD = 1e9;
    for (var i = 0; i < G.world.trees.length; i++) {
      var t = G.world.trees[i];
      var d = W.dist(p.x, p.y, t.x, t.y);
      if (d < bestD) { bestD = d; best = t; }
    }
    if (best) {
      p.x = best.x - 52; p.y = best.y + 30;
      p.facing = Math.atan2(best.y - p.y, best.x - p.x);
      return best;
    }
    return null;
  }

  function placeCampfire(G, dx, dy) {
    var p = G.player;
    G.world.campfires.push({ x: p.x + dx, y: p.y + dy, fuel: 240 });
  }

  function spawnWolvesAt(G, positions) {
    for (var i = 0; i < positions.length; i++) {
      G.world.wolves.push({
        x: positions[i][0], y: positions[i][1],
        hp: 30, maxHp: 30, state: 'chase', attackCd: 0,
        speed: 95, ph: i * 1.7,
      });
    }
  }

  // Returns true when a shot scene was applied (game runs frozen).
  function applyShot(G) {
    var q = params();
    var shot = q.shot || '';
    if (!shot) return false;
    var p = G.player, w = G.world;
    G.frozen = true;
    G.state = 'playing';
    G.craftOpen = false;
    if (shot === 'day') {
      w.day = 1; w.time = 0.22; // bright morning
      p.inv = { wood: 6, stone: 3, fiber: 2, berries: 4, meat: 0, cooked: 1 };
      p.hp = 96; p.hunger = 82;
      var tree = nearTrees(G, 1);
      if (tree) { tree.hp = 2; p.gather = { kind: 'tree', node: tree, index: w.trees.indexOf(tree), t: 0.3, dur: 0.55 }; p.swing = 0.2; p.swingKind = 'chop'; }
      placeCampfire(G, 130, -70);
      E.spawnRabbits(G, 0);
      // One wolf lurking at the treeline: the threat, visible at day's edge.
      spawnWolvesAt(G, [[p.x + 330, p.y - 90]]);
      G.world.wolves[0].state = 'stalk';
      w.gatheredTotal = 12; w.craftedTotal = 1;
      G.toasts.push({ text: 'Day 1 — gather wood & stone, then build a campfire', color: '#ffe9a8', life: 99, max: 99 });
    } else if (shot === 'night') {
      w.day = 2; w.time = 0.78; // deep night
      p.inv = { wood: 9, stone: 5, fiber: 3, berries: 2, meat: 1, cooked: 2 };
      p.hp = 88; p.hunger = 64; p.torch = true;
      p.x = 1200; p.y = 700; p.facing = -0.6;
      placeCampfire(G, 110, -40);
      // Close enough to catch the torch light at the edge — bodies visible,
      // eyes glowing past it.
      spawnWolvesAt(G, [[p.x + 185, p.y - 95], [p.x + 215, p.y + 85], [p.x - 180, p.y - 120]]);
      w.gatheredTotal = 31; w.craftedTotal = 2;
      G.toasts.push({ text: 'Night 2 — wolves hunt in the dark. Stay by the fire!', color: '#c9a2ff', life: 99, max: 99 });
    } else if (shot === 'build') {
      w.day = 1; w.time = 0.42; // golden afternoon
      p.inv = { wood: 8, stone: 6, fiber: 4, berries: 5, meat: 1, cooked: 1 };
      p.hp = 100; p.hunger = 90; p.torch = true;
      p.x = 1200; p.y = 700; p.facing = 0.4;
      placeCampfire(G, 120, -60);
      G.world.fences.push({ x: p.x + 60, y: p.y + 70, hp: 40, maxHp: 40 });
      G.world.fences.push({ x: p.x + 120, y: p.y + 70, hp: 40, maxHp: 40 });
      G.world.fences.push({ x: p.x + 180, y: p.y + 70, hp: 32, maxHp: 40 });
      G.craftOpen = true;
      w.gatheredTotal = 24; w.craftedTotal = 3;
      G.toasts.push({ text: 'Crafted a campfire + fences — the camp holds for the night', color: '#ffe9a8', life: 99, max: 99 });
    } else if (shot === 'threat') {
      w.day = 3; w.time = 0.72; // just past midnight
      p.inv = { wood: 4, stone: 2, fiber: 1, berries: 1, meat: 2, cooked: 0 };
      p.hp = 62; p.hunger = 41; p.torch = true; p.axeLevel = 2;
      p.x = 1200; p.y = 700; p.facing = 0.9;
      p.swing = 0.22; p.swingKind = 'attack';
      placeCampfire(G, -150, -110);
      spawnWolvesAt(G, [[p.x + 62, p.y + 40], [p.x + 145, p.y - 85], [p.x - 155, p.y + 105]]);
      G.world.wolves[0].hp = 15;
      G.shake = 0;
      w.gatheredTotal = 40; w.wolvesSlain = 2; w.craftedTotal = 4;
      G.toasts.push({ text: 'A wolf lunges! Fight back — click to swing the axe', color: '#ff8a7a', life: 99, max: 99 });
    } else {
      return false;
    }
    // Rabbits grazing in every scene keep the world alive.
    if (shot !== 'night' && shot !== 'threat') {
      E.spawnRabbits(G, 2);
      var r = G.world.rabbits[0];
      if (r) { r.x = p.x + 300; r.y = p.y + 90; }
    }
    return true;
  }

  global.EmberShots = { applyShot: applyShot, params: params };
})(typeof window !== 'undefined' ? window : this);
