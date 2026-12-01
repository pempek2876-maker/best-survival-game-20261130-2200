// entities.js — player, wolves, rabbits, gathering, crafting and combat.
// One job: the living rules of EMBERFALL.
(function (global) {
  'use strict';

  var W = global.EmberWorld;
  var Audio = global.EmberAudio;
  var Input = global.EmberInput;

  var SLOT_ORDER = ['wood', 'stone', 'fiber', 'berries', 'meat', 'cooked'];
  var SLOT_LABEL = { wood: 'Wood', stone: 'Stone', fiber: 'Fiber', berries: 'Berries', meat: 'Raw Meat', cooked: 'Cooked Meat' };
  var SLOT_COLOR = { wood: '#a9713d', stone: '#9aa0a8', fiber: '#c9b458', berries: '#d6455a', meat: '#c96a5a', cooked: '#e08a3c' };

  var RECIPES = [
    { id: 'campfire', name: 'Campfire', cost: { wood: 5, stone: 3 }, desc: 'Light + warmth. Wolves keep away.' },
    { id: 'torch', name: 'Torch', cost: { wood: 2, fiber: 1 }, desc: 'Carried light for the night.' },
    { id: 'fence', name: 'Wooden Fence', cost: { wood: 3 }, desc: 'Blocks wolves. They chew it slowly.' },
    { id: 'bandage', name: 'Bandage', cost: { fiber: 2 }, desc: 'Heal +30 HP right now.' },
    { id: 'axe', name: 'Stone Axe', cost: { stone: 3, wood: 2 }, desc: 'Gather twice as fast. One-time.' },
  ];

  function newPlayer(x, y) {
    return {
      x: x, y: y, r: 14, hp: 100, maxHp: 100, hunger: 100, maxHunger: 100,
      speed: 135, facing: -Math.PI / 2, swing: 0, swingKind: 'chop',
      axeLevel: 1, torch: false, inv: { wood: 0, stone: 0, fiber: 0, berries: 2, meat: 0, cooked: 0 },
      selected: 0, gather: null, hurtCd: 0, cookCd: 0, steps: 0,
    };
  }

  function toast(G, text, color) {
    G.toasts.push({ text: text, color: color || '#ffe9a8', life: 3.2, max: 3.2 });
    if (G.toasts.length > 4) G.toasts.shift();
  }

  function inLake(world, x, y) {
    var lx = (x - world.lake.x) / world.lake.rx;
    var ly = (y - world.lake.y) / world.lake.ry;
    return lx * lx + ly * ly < 1;
  }

  function collideNodes(G, p) {
    var solids = [];
    var i;
    for (i = 0; i < G.world.trees.length; i++) solids.push({ x: G.world.trees[i].x, y: G.world.trees[i].y, r: 16 });
    for (i = 0; i < G.world.rocks.length; i++) solids.push({ x: G.world.rocks[i].x, y: G.world.rocks[i].y, r: G.world.rocks[i].size * 0.8 });
    for (i = 0; i < G.world.fences.length; i++) solids.push({ x: G.world.fences[i].x, y: G.world.fences[i].y, r: 20 });
    for (i = 0; i < solids.length; i++) {
      var s = solids[i];
      var d = W.dist(p.x, p.y, s.x, s.y);
      var min = p.r + s.r;
      if (d < min && d > 0.01) {
        p.x = s.x + (p.x - s.x) / d * min;
        p.y = s.y + (p.y - s.y) / d * min;
      }
    }
    if (inLake(G.world, p.x, p.y)) {
      // Push out of the lake ellipse.
      var lx = (p.x - G.world.lake.x) / G.world.lake.rx;
      var ly = (p.y - G.world.lake.y) / G.world.lake.ry;
      var len = Math.sqrt(lx * lx + ly * ly) || 1;
      p.x = G.world.lake.x + (lx / len) * (G.world.lake.rx + 2);
      p.y = G.world.lake.y + (ly / len) * (G.world.lake.ry + 2);
    }
    p.x = Math.max(20, Math.min(G.world.width - 20, p.x));
    p.y = Math.max(20, Math.min(G.world.height - 20, p.y));
  }

  function nearestNode(G) {
    var p = G.player;
    var best = null, bestD = 105;
    var i, d;
    for (i = 0; i < G.world.trees.length; i++) {
      d = W.dist(p.x, p.y, G.world.trees[i].x, G.world.trees[i].y);
      if (d < bestD) { bestD = d; best = { kind: 'tree', node: G.world.trees[i], index: i }; }
    }
    for (i = 0; i < G.world.rocks.length; i++) {
      d = W.dist(p.x, p.y, G.world.rocks[i].x, G.world.rocks[i].y);
      if (d < bestD) { bestD = d; best = { kind: 'rock', node: G.world.rocks[i], index: i }; }
    }
    for (i = 0; i < G.world.bushes.length; i++) {
      if (G.world.bushes[i].berries <= 0) continue;
      d = W.dist(p.x, p.y, G.world.bushes[i].x, G.world.bushes[i].y);
      if (d < bestD) { bestD = d; best = { kind: 'bush', node: G.world.bushes[i], index: i }; }
    }
    for (i = 0; i < G.world.fibers.length; i++) {
      d = W.dist(p.x, p.y, G.world.fibers[i].x, G.world.fibers[i].y);
      if (d < bestD) { bestD = d; best = { kind: 'fiber', node: G.world.fibers[i], index: i }; }
    }
    return best;
  }

  function nearestWolf(G, range) {
    var p = G.player, best = null, bestD = range || 80;
    for (var i = 0; i < G.world.wolves.length; i++) {
      var w = G.world.wolves[i];
      var d = W.dist(p.x, p.y, w.x, w.y);
      if (d < bestD) { bestD = d; best = w; }
    }
    return best;
  }

  function nearestRabbit(G, range) {
    var p = G.player, best = null, bestD = range || 80;
    for (var i = 0; i < G.world.rabbits.length; i++) {
      var r = G.world.rabbits[i];
      var d = W.dist(p.x, p.y, r.x, r.y);
      if (d < bestD) { bestD = d; best = r; }
    }
    return best;
  }

  function give(G, item, n) {
    G.player.inv[item] = (G.player.inv[item] || 0) + n;
    G.world.gatheredTotal += n;
  }

  function finishGather(G) {
    var g = G.player.gather;
    if (!g) return;
    var w = G.world;
    if (g.kind === 'tree') {
      give(G, 'wood', 1);
      W.addFloater(w, g.node.x, g.node.y - 30, '+1 Wood', '#e8b06a');
      W.burst(w, g.node.x, g.node.y - 10, 'chip', 7);
      Audio.play('chop');
      g.node.hp--;
      if (g.node.hp <= 0) {
        W.burst(w, g.node.x, g.node.y, 'chip', 16);
        w.trees.splice(g.index, 1);
        toast(G, 'Tree felled! +1 Wood', '#e8b06a');
      }
    } else if (g.kind === 'rock') {
      give(G, 'stone', 1);
      W.addFloater(w, g.node.x, g.node.y - 24, '+1 Stone', '#cfd6de');
      W.burst(w, g.node.x, g.node.y - 8, 'stone', 7);
      Audio.play('chop');
      g.node.hp--;
      if (g.node.hp <= 0) {
        W.burst(w, g.node.x, g.node.y, 'stone', 14);
        w.rocks.splice(g.index, 1);
      }
    } else if (g.kind === 'bush') {
      give(G, 'berries', 1);
      W.addFloater(w, g.node.x, g.node.y - 22, '+1 Berry', '#ff7d92');
      Audio.play('pickup');
      g.node.berries--;
      g.node.regrow = 0;
    } else if (g.kind === 'fiber') {
      give(G, 'fiber', 1);
      W.addFloater(w, g.node.x, g.node.y - 20, '+1 Fiber', '#e8d06a');
      Audio.play('pickup');
      w.fibers.splice(g.index, 1);
    }
    G.player.gather = null;
  }

  // Click / Space: attack a creature in range, else start gathering.
  function tryUseTool(G) {
    var p = G.player;
    if (p.swing > 0 || p.gather) return;
    var wolf = nearestWolf(G, 82);
    var rabbit = nearestRabbit(G, 82);
    var target = null;
    if (wolf && (!rabbit || W.dist(p.x, p.y, wolf.x, wolf.y) <= W.dist(p.x, p.y, rabbit.x, rabbit.y))) target = { kind: 'wolf', e: wolf };
    else if (rabbit) target = { kind: 'rabbit', e: rabbit };
    p.swing = 0.32;
    p.swingKind = target ? 'attack' : 'chop';
    if (target) {
      var dmg = 15 * p.axeLevel;
      target.e.hp -= dmg;
      Audio.play('wolfHit');
      W.burst(G.world, target.e.x, target.e.y - 8, 'hit', 8);
      W.addFloater(G.world, target.e.x, target.e.y - 26, '-' + dmg, '#ff5a4e');
      if (target.kind === 'wolf') {
        if (target.e.hp <= 0) {
          G.world.wolvesSlain++;
          give(G, 'meat', 1);
          W.addFloater(G.world, target.e.x, target.e.y - 40, '+1 Raw Meat', '#e08a6a');
          G.world.wolves.splice(G.world.wolves.indexOf(target.e), 1);
          toast(G, 'Wolf slain! +1 Raw Meat — cook it at a campfire', '#ffb08a');
        } else if (target.e.hp <= 10) {
          target.e.state = 'flee';
        }
      } else {
        give(G, 'meat', 1);
        W.addFloater(G.world, target.e.x, target.e.y - 20, '+1 Raw Meat', '#e08a6a');
        G.world.rabbits.splice(G.world.rabbits.indexOf(target.e), 1);
        toast(G, 'Rabbit caught! +1 Raw Meat', '#e08a6a');
      }
    } else {
      var node = nearestNode(G);
      if (node) {
        var speed = p.axeLevel === 2 ? 0.55 : 1;
        var dur = node.kind === 'tree' ? 0.55 * speed : node.kind === 'rock' ? 0.6 * speed : 0.4;
        p.gather = { kind: node.kind, node: node.node, index: node.index, t: 0, dur: dur };
      }
    }
  }

  function canAfford(p, cost) {
    for (var k in cost) if ((p.inv[k] || 0) < cost[k]) return false;
    return true;
  }
  function pay(p, cost) {
    for (var k in cost) p.inv[k] -= cost[k];
  }

  function craftRecipe(G, id) {
    var p = G.player;
    for (var i = 0; i < RECIPES.length; i++) {
      if (RECIPES[i].id !== id) continue;
      var r = RECIPES[i];
      if (id === 'axe' && p.axeLevel === 2) { toast(G, 'Stone Axe already owned', '#ffd27a'); return false; }
      if (id === 'torch' && p.torch) { toast(G, 'Torch already lit', '#ffd27a'); return false; }
      if (!canAfford(p, r.cost)) { toast(G, 'Not enough materials for ' + r.name, '#ff8a7a'); return false; }
      pay(p, r.cost);
      G.world.craftedTotal++;
      if (id === 'campfire') {
        G.world.campfires.push({ x: p.x + Math.cos(p.facing) * 46, y: p.y + Math.sin(p.facing) * 46, fuel: 240 });
        Audio.play('build');
        toast(G, 'Campfire built! Wolves fear its light. Cook meat nearby (E).', '#ffb35a');
      } else if (id === 'torch') {
        p.torch = true;
        Audio.play('craft');
        toast(G, 'Torch lit — the night is less dark now', '#ffd27a');
      } else if (id === 'fence') {
        G.world.fences.push({ x: p.x + Math.cos(p.facing) * 44, y: p.y + Math.sin(p.facing) * 44, hp: 40, maxHp: 40 });
        Audio.play('build');
        toast(G, 'Wooden fence raised', '#d8b078');
      } else if (id === 'bandage') {
        p.hp = Math.min(p.maxHp, p.hp + 30);
        Audio.play('eat');
        toast(G, 'Bandage used: +30 HP', '#8ae6a0');
      } else if (id === 'axe') {
        p.axeLevel = 2;
        Audio.play('craft');
        toast(G, 'Stone Axe crafted — gathering twice as fast!', '#8ac6ff');
      }
      return true;
    }
    return false;
  }

  function eatBerry(G) {
    var p = G.player;
    if ((p.inv.berries || 0) <= 0) { toast(G, 'No berries — pick some from red bushes', '#ff8a7a'); return; }
    p.inv.berries--;
    p.hunger = Math.min(p.maxHunger, p.hunger + 18);
    p.hp = Math.min(p.maxHp, p.hp + 2);
    Audio.play('eat');
    W.addFloater(G.world, p.x, p.y - 26, '+18 Hunger', '#ff9db0');
  }
  function eatCooked(G) {
    var p = G.player;
    if ((p.inv.cooked || 0) <= 0) { toast(G, 'No cooked meat — cook raw meat at a campfire (E)', '#ff8a7a'); return; }
    p.inv.cooked--;
    p.hunger = Math.min(p.maxHunger, p.hunger + 35);
    p.hp = Math.min(p.maxHp, p.hp + 5);
    Audio.play('eat');
    W.addFloater(G.world, p.x, p.y - 26, '+35 Hunger', '#ffb35a');
  }

  function spawnNightWolves(G) {
    var w = G.world;
    var n = 2 + Math.min(G.world.day - 1, 4);
    for (var i = 0; i < n; i++) {
      var edge = Math.floor(Math.random() * 4);
      var x = edge === 0 ? 60 : edge === 1 ? w.width - 60 : 60 + Math.random() * (w.width - 120);
      var y = edge === 2 ? 60 : edge === 3 ? w.height - 60 : 60 + Math.random() * (w.height - 120);
      w.wolves.push({ x: x, y: y, hp: 30, maxHp: 30, state: 'stalk', attackCd: 0, speed: 92 + Math.random() * 16, ph: Math.random() * 6.28 });
    }
    Audio.play('howl');
    toast(G, 'Night falls — ' + n + ' wolves stir in the dark!', '#c9a2ff');
  }

  function spawnRabbits(G, n) {
    var w = G.world;
    for (var i = 0; i < n; i++) {
      var x = 100 + Math.random() * (w.width - 200);
      var y = 100 + Math.random() * (w.height - 200);
      if (W.dist(x, y, G.player.x, G.player.y) < 200) continue;
      w.rabbits.push({ x: x, y: y, hp: 1, state: 'wander', tx: x, ty: y, wait: 0, flee: 0 });
    }
  }

  function updatePlayer(G, dt) {
    var p = G.player;
    var w = G.world;
    var k = Input.keys;
    // Aim at the mouse.
    var mx = Input.mouse.worldX - p.x, my = Input.mouse.worldY - p.y;
    if (mx * mx + my * my > 4) p.facing = Math.atan2(my, mx);
    // Move.
    var dx = 0, dy = 0;
    if (k['w'] || k['ArrowUp']) dy -= 1;
    if (k['s'] || k['ArrowDown']) dy += 1;
    if (k['a'] || k['ArrowLeft']) dx -= 1;
    if (k['d'] || k['ArrowRight']) dx += 1;
    var moving = dx !== 0 || dy !== 0;
    var sprint = (k['Shift']) && p.hunger > 5;
    if (moving) {
      if (p.gather) p.gather = null; // moving cancels gathering
      var len = Math.sqrt(dx * dx + dy * dy);
      var sp = p.speed * (sprint ? 1.6 : 1);
      p.x += dx / len * sp * dt;
      p.y += dy / len * sp * dt;
      p.steps += sp * dt;
    }
    collideNodes(G, p);
    // Hunger + health.
    p.hunger -= dt * (sprint && moving ? 1.25 : 0.5);
    if (p.hunger <= 0) { p.hunger = 0; p.hp -= 2.5 * dt; }
    var nearFire = false;
    for (var i = 0; i < w.campfires.length; i++) {
      if (W.dist(p.x, p.y, w.campfires[i].x, w.campfires[i].y) < 120) { nearFire = true; break; }
    }
    if (nearFire && !W.daylight(w.time).isNight) p.hp = Math.min(p.maxHp, p.hp + 1.5 * dt);
    if (p.hurtCd > 0) p.hurtCd -= dt;
    if (p.swing > 0) p.swing -= dt;
    if (p.cookCd > 0) p.cookCd -= dt;
    // Gathering progress.
    if (p.gather) {
      var g = p.gather;
      var stillNear = W.dist(p.x, p.y, g.node.x, g.node.y) < 115;
      var nodeAlive = (g.kind === 'tree' && w.trees[g.index] === g.node) ||
        (g.kind === 'rock' && w.rocks[g.index] === g.node) ||
        (g.kind === 'bush' && w.bushes[g.index] === g.node) ||
        (g.kind === 'fiber' && w.fibers[g.index] === g.node);
      if (!stillNear || !nodeAlive) { p.gather = null; }
      else {
        g.t += dt;
        if (Math.random() < dt * 8) W.burst(w, g.node.x, g.node.y - 12, 'chip', 1);
        if (g.t >= g.dur) finishGather(G);
      }
    }
    // Cook at campfire with E.
    if (Input.wasPressed('e')) {
      var fire = null;
      for (var j = 0; j < w.campfires.length; j++) {
        if (W.dist(p.x, p.y, w.campfires[j].x, w.campfires[j].y) < 90) { fire = w.campfires[j]; break; }
      }
      if (fire && (p.inv.meat || 0) > 0 && p.cookCd <= 0) {
        p.inv.meat--; p.inv.cooked = (p.inv.cooked || 0) + 1;
        p.cookCd = 0.8;
        Audio.play('fire');
        W.addFloater(w, fire.x, fire.y - 26, 'Cooked! +1 Cooked Meat', '#ffb35a');
      } else if (!p.gather) {
        var node = nearestNode(G);
        if (node) {
          var spd = p.axeLevel === 2 ? 0.55 : 1;
          var dur = node.kind === 'tree' ? 0.55 * spd : node.kind === 'rock' ? 0.6 * spd : 0.4;
          p.gather = { kind: node.kind, node: node.node, index: node.index, t: 0, dur: dur };
          p.swing = 0.32; p.swingKind = 'chop';
        }
      }
    }
    if (Input.consumeClick() || Input.wasPressed(' ')) tryUseTool(G);
    if (Input.wasPressed('f')) eatBerry(G);
    if (Input.wasPressed('c') || Input.wasPressed('b')) G.craftOpen = !G.craftOpen;
    if (Input.wasPressed('m')) { var m = Audio.toggleMute(); toast(G, m ? 'Sound muted' : 'Sound on', '#cfd6de'); }
    if (Input.wasPressed('p')) { G.paused = !G.paused; toast(G, G.paused ? 'Paused' : 'Resumed', '#cfd6de'); }
    // Number keys select an inventory slot; clicking a food slot eats it.
    for (var s = 1; s <= 6; s++) {
      if (Input.wasPressed(String(s))) p.selected = s - 1;
    }
    if (p.hp <= 0) { p.hp = 0; G.state = 'gameover'; Audio.play('death'); }
  }

  function updateWolves(G, dt) {
    var w = G.world, p = G.player;
    for (var i = w.wolves.length - 1; i >= 0; i--) {
      var wolf = w.wolves[i];
      if (wolf.attackCd > 0) wolf.attackCd -= dt;
      var d = W.dist(wolf.x, wolf.y, p.x, p.y);
      // Campfire keeps wolves at bay.
      var fireNear = null;
      for (var j = 0; j < w.campfires.length; j++) {
        if (W.dist(wolf.x, wolf.y, w.campfires[j].x, w.campfires[j].y) < 170) { fireNear = w.campfires[j]; break; }
      }
      if (wolf.state === 'flee' || !W.daylight(w.time).isNight) {
        // Flee to the nearest edge, then despawn.
        var tx = wolf.x < w.width / 2 ? 40 : w.width - 40;
        var ty = wolf.y < w.height / 2 ? 40 : w.height - 40;
        var fa = Math.atan2(ty - wolf.y, tx - wolf.x);
        wolf.x += Math.cos(fa) * wolf.speed * 1.3 * dt;
        wolf.y += Math.sin(fa) * wolf.speed * 1.3 * dt;
        if (wolf.x < 50 || wolf.x > w.width - 50 || wolf.y < 50 || wolf.y > w.height - 50) w.wolves.splice(i, 1);
        continue;
      }
      if (fireNear && d < 200) {
        // Circle the fire's edge, snarling.
        var ca = Math.atan2(wolf.y - fireNear.y, wolf.x - fireNear.x) + dt * 0.7;
        wolf.x = fireNear.x + Math.cos(ca) * 178;
        wolf.y = fireNear.y + Math.sin(ca) * 178;
        continue;
      }
      if (wolf.state === 'stalk' && d < 520) wolf.state = 'chase';
      if (wolf.state === 'chase') {
        // Fences block: chew the nearest fence in the way.
        var fence = null;
        for (var k = 0; k < w.fences.length; k++) {
          if (W.dist(wolf.x, wolf.y, w.fences[k].x, w.fences[k].y) < 46) { fence = w.fences[k]; break; }
        }
        if (fence) {
          if (wolf.attackCd <= 0) {
            fence.hp -= 8;
            wolf.attackCd = 0.9;
            W.burst(w, fence.x, fence.y, 'chip', 4);
            Audio.play('chop');
            if (fence.hp <= 0) {
              w.fences.splice(w.fences.indexOf(fence), 1);
              toast(G, 'A wolf chewed through your fence!', '#ff8a7a');
            }
          }
          continue;
        }
        var a = Math.atan2(p.y - wolf.y, p.x - wolf.x);
        wolf.x += Math.cos(a) * wolf.speed * dt;
        wolf.y += Math.sin(a) * wolf.speed * dt;
        if (d < 32 && wolf.attackCd <= 0 && p.hurtCd <= 0) {
          p.hp -= 12;
          p.hurtCd = 0.7;
          wolf.attackCd = 1.0;
          G.shake = 7;
          Audio.play('hurt');
          W.addFloater(w, p.x, p.y - 26, '-12 HP!', '#ff5a4e');
          W.burst(w, p.x, p.y - 8, 'hit', 10);
          if (p.hp <= 0) { p.hp = 0; G.state = 'gameover'; Audio.play('death'); }
        }
      } else {
        // Stalk: slow approach.
        var sa = Math.atan2(p.y - wolf.y, p.x - wolf.x);
        wolf.x += Math.cos(sa) * wolf.speed * 0.35 * dt;
        wolf.y += Math.sin(sa) * wolf.speed * 0.35 * dt;
      }
    }
  }

  function updateRabbits(G, dt) {
    var w = G.world, p = G.player;
    for (var i = 0; i < w.rabbits.length; i++) {
      var r = w.rabbits[i];
      var d = W.dist(r.x, r.y, p.x, p.y);
      if (d < 120) {
        r.flee = 1.5;
        var fa = Math.atan2(r.y - p.y, r.x - p.x);
        r.x += Math.cos(fa) * 150 * dt;
        r.y += Math.sin(fa) * 150 * dt;
      } else if (r.flee > 0) {
        r.flee -= dt;
        var fa2 = Math.atan2(r.y - p.y, r.x - p.x);
        r.x += Math.cos(fa2) * 110 * dt;
        r.y += Math.sin(fa2) * 110 * dt;
      } else {
        r.wait -= dt;
        if (r.wait <= 0) {
          r.tx = Math.max(40, Math.min(w.width - 40, r.x + (Math.random() - 0.5) * 220));
          r.ty = Math.max(40, Math.min(w.height - 40, r.y + (Math.random() - 0.5) * 220));
          r.wait = 1.5 + Math.random() * 2.5;
        }
        var wa = Math.atan2(r.ty - r.y, r.tx - r.x);
        var wd = W.dist(r.x, r.y, r.tx, r.ty);
        if (wd > 8) { r.x += Math.cos(wa) * 34 * dt; r.y += Math.sin(wa) * 34 * dt; }
      }
      r.x = Math.max(20, Math.min(w.width - 20, r.x));
      r.y = Math.max(20, Math.min(w.height - 20, r.y));
    }
  }

  global.EmberEntities = {
    SLOT_ORDER: SLOT_ORDER, SLOT_LABEL: SLOT_LABEL, SLOT_COLOR: SLOT_COLOR,
    RECIPES: RECIPES, newPlayer: newPlayer, toast: toast,
    updatePlayer: updatePlayer, updateWolves: updateWolves, updateRabbits: updateRabbits,
    spawnNightWolves: spawnNightWolves, spawnRabbits: spawnRabbits,
    craftRecipe: craftRecipe, eatBerry: eatBerry, eatCooked: eatCooked,
    nearestNode: nearestNode, nearestWolf: nearestWolf, tryUseTool: tryUseTool,
    inLake: inLake,
  };
})(typeof window !== 'undefined' ? window : this);
