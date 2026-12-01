// main.js — game loop, state machine and camera for EMBERFALL.
(function (global) {
  'use strict';

  var W = global.EmberWorld;
  var E = global.EmberEntities;
  var R = global.EmberRender;
  var Input = global.EmberInput;
  var Audio = global.EmberAudio;
  var Shots = global.EmberShots;

  var VW = 1280, VH = 480;

  function boot() {
    var canvas = document.getElementById('game');
    var ctx = canvas.getContext('2d');
    Input.init(canvas);

    var q = Shots.params();
    var seed = q.seed ? Number(q.seed) : 20261130;
    var world = W.makeWorld(seed);

    var G = {
      canvas: canvas, ctx: ctx, world: world,
      player: E.newPlayer(world.width / 2, world.height / 2),
      state: 'title', paused: false, craftOpen: false,
      toasts: [], shake: 0, cam: { x: 0, y: 0 },
      time: 0, frozen: false, menuRects: [],
      prevNight: false, prevTime: world.time, frames: 0,
    };
    E.spawnRabbits(G, 3);
    Shots.applyShot(G);

    // Title screen shows the world behind it; start the clock at morning.
    if (G.state === 'title') { world.time = 0.18; }

    function updateCamera(dt) {
      var p = G.player;
      var lookX = (Input.mouse.worldX - p.x) * 0.12;
      var lookY = (Input.mouse.worldY - p.y) * 0.12;
      lookX = Math.max(-60, Math.min(60, lookX));
      lookY = Math.max(-60, Math.min(60, lookY));
      var tx = p.x + lookX - VW / 2;
      var ty = p.y + lookY - VH / 2;
      tx = Math.max(0, Math.min(world.width - VW, tx));
      ty = Math.max(0, Math.min(world.height - VH, ty));
      var k = 1 - Math.exp(-6 * dt);
      G.cam.x += (tx - G.cam.x) * k;
      G.cam.y += (ty - G.cam.y) * k;
      Input.mouse.worldX = Input.mouse.x + G.cam.x;
      Input.mouse.worldY = Input.mouse.y + G.cam.y;
    }

    function handleUiClick() {
      if (!Input.mouse.clicked) return false;
      var mx = Input.mouse.x, my = Input.mouse.y;
      if (G.state === 'title') {
        Input.consumeClick();
        startGame();
        return true;
      }
      if (G.state === 'gameover') {
        Input.consumeClick();
        return true; // R restarts; clicks ignored.
      }
      if (G.craftOpen && G.menuRects) {
        for (var i = 0; i < G.menuRects.length; i++) {
          var r = G.menuRects[i];
          if (mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h) {
            Input.consumeClick();
            E.craftRecipe(G, r.id);
            return true;
          }
        }
      }
      // Inventory bar clicks: select the slot; food slots eat on click.
      var slotW = 64, gap = 8, totalW = 6 * slotW + 5 * gap;
      var startX = (VW - totalW) / 2, y0 = VH - 62;
      if (my >= y0 && my <= y0 + 44 && mx >= startX && mx <= startX + totalW) {
        var idx = Math.floor((mx - startX) / (slotW + gap));
        if (idx >= 0 && idx < 6) {
          Input.consumeClick();
          G.player.selected = idx;
          var item = E.SLOT_ORDER[idx];
          if (item === 'berries') E.eatBerry(G);
          else if (item === 'cooked') E.eatCooked(G);
          return true;
        }
      }
      return false;
    }

    function startGame() {
      G.state = 'playing';
      Audio.ensure();
      Audio.play('dawn');
      E.toast(G, 'Day 1 — gather, build, survive the night!', '#ffe9a8');
    }

    function restart() {
      var seed2 = (Math.random() * 1e9) | 0;
      G.world = W.makeWorld(seed2);
      G.player = E.newPlayer(G.world.width / 2, G.world.height / 2);
      G.state = 'playing';
      G.paused = false;
      G.craftOpen = false;
      G.toasts = [];
      G.shake = 0;
      G.prevNight = false;
      G.prevTime = G.world.time;
      E.spawnRabbits(G, 3);
      E.toast(G, 'Day 1 — gather, build, survive the night!', '#ffe9a8');
    }

    function frame(now) {
      requestAnimationFrame(frame);
      var dt = 0.016;
      if (G._last) dt = Math.min(0.05, (now - G._last) / 1000);
      G._last = now;
      G.time += dt;
      G.frames++;

      if (G.state === 'playing' && !G.paused && !G.frozen) {
        handleUiClick();
        W.updateWorld(G.world, dt);
        // Day rolled over: new dawn.
        if (G.world.time < G.prevTime) {
          Audio.play('dawn');
          E.toast(G, 'Day ' + G.world.day + ' — the sun rises. Gather while it lasts!', '#ffe9a8');
          E.spawnRabbits(G, 2);
        }
        G.prevTime = G.world.time;
        var dl = W.daylight(G.world.time);
        if (dl.isNight && !G.prevNight) {
          E.spawnNightWolves(G);
          Audio.play('night');
        }
        G.prevNight = dl.isNight;
        E.updatePlayer(G, dt);
        E.updateWolves(G, dt);
        E.updateRabbits(G, dt);
        for (var i = G.toasts.length - 1; i >= 0; i--) {
          G.toasts[i].life -= dt;
          if (G.toasts[i].life <= 0) G.toasts.splice(i, 1);
        }
        if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 30);
      } else if (G.state === 'title') {
        handleUiClick();
        if (Input.wasPressed('Enter')) startGame();
        W.updateWorld(G.world, dt * 0.25);
      } else if (G.state === 'gameover') {
        if (Input.wasPressed('r')) restart();
        if (Input.consumeClick()) { /* ignore */ }
      } else if (G.frozen) {
        // Screenshot scenes: animate flames and water, hold everything else.
        G.time += 0;
      }

      updateCamera(G.frozen ? 1 : dt);
      if (G.frozen) {
        // Snap the camera straight onto the staged player.
        G.cam.x = Math.max(0, Math.min(G.world.width - VW, G.player.x - VW / 2));
        G.cam.y = Math.max(0, Math.min(G.world.height - VH, G.player.y - VH / 2));
        Input.mouse.worldX = Input.mouse.x + G.cam.x;
        Input.mouse.worldY = Input.mouse.y + G.cam.y;
      }

      R.render(G);
      Input.endFrame();

      if (G.frames === 3) {
        window.__survival_ready = true;
        window.__survival_state = function () {
          return {
            state: G.state, day: G.world.day, time: G.world.time,
            hp: G.player.hp, hunger: G.player.hunger,
            wolves: G.world.wolves.length, rabbits: G.world.rabbits.length,
            inv: G.player.inv, campfires: G.world.campfires.length,
            fences: G.world.fences.length, gathered: G.world.gatheredTotal,
          };
        };
      }
      if (G.state === 'gameover' && !G._bestSaved) {
        G._bestSaved = true;
        try {
          var best = Number(window.localStorage.getItem('emberfall_best') || 0);
          var days = G.world.day - 1;
          if (days > best) window.localStorage.setItem('emberfall_best', String(days));
        } catch (e) { /* storage is best-effort */ }
      }
      if (G.state === 'playing') G._bestSaved = false;
    }

    window.__emberfall = G;
    requestAnimationFrame(frame);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(typeof window !== 'undefined' ? window : this);
