// render.js — all drawing for EMBERFALL: world, entities, night light, HUD, screens.
(function (global) {
  'use strict';

  var W = global.EmberWorld;
  var E = global.EmberEntities;
  var VW = 1280, VH = 480;

  var lightCanvas = null;

  function ensureBackground(world) {
    if (world._bg) return world._bg;
    var bg = document.createElement('canvas');
    bg.width = world.width; bg.height = world.height;
    var b = bg.getContext('2d');
    b.fillStyle = '#4a7a38';
    b.fillRect(0, 0, world.width, world.height);
    // Grass patches from deterministic noise.
    var s = 42;
    for (var ty = 0; ty < world.height / 48; ty++) {
      for (var tx = 0; tx < world.width / 48; tx++) {
        var n = W.smoothNoise(tx * 0.55, ty * 0.55, s);
        if (n > 0.62) { b.fillStyle = 'rgba(46,110,52,0.55)'; b.fillRect(tx * 48, ty * 48, 48, 48); }
        else if (n < 0.34) { b.fillStyle = 'rgba(140,170,80,0.35)'; b.fillRect(tx * 48, ty * 48, 48, 48); }
      }
    }
    // Grass blades.
    var r = W.rng(world.seed + 7);
    for (var i = 0; i < 900; i++) {
      var x = r() * world.width, y = r() * world.height;
      b.strokeStyle = r() < 0.5 ? 'rgba(30,90,40,0.5)' : 'rgba(120,160,70,0.5)';
      b.beginPath(); b.moveTo(x, y); b.lineTo(x + 2, y - 6); b.stroke();
    }
    // Flowers.
    for (var j = 0; j < world.flowers.length; j++) {
      var f = world.flowers[j];
      b.fillStyle = f.c;
      b.beginPath(); b.arc(f.x, f.y, 3, 0, 6.29); b.fill();
    }
    world._bg = bg;
    return bg;
  }

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawTree(ctx, t, time) {
    var sway = Math.sin(time * 1.3 + t.sway) * 2;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(t.x + 4, t.y + 14, 20, 8, 0, 0, 6.29); ctx.fill();
    // Trunk.
    ctx.fillStyle = '#6b4a26';
    ctx.fillRect(t.x - 4, t.y - 2, 8, 18);
    // Canopy.
    ctx.fillStyle = t.kind === 'pine' ? '#2c6b34' : '#3f8a3a';
    ctx.beginPath();
    if (t.kind === 'pine') {
      ctx.moveTo(t.x - 22 + sway, t.y - 6);
      ctx.lineTo(t.x + sway, t.y - 52);
      ctx.lineTo(t.x + 22 + sway, t.y - 6);
    } else {
      ctx.arc(t.x + sway, t.y - 22, 22, 0, 6.29);
    }
    ctx.fill();
    ctx.fillStyle = t.kind === 'pine' ? '#3a8a44' : '#57a854';
    ctx.beginPath();
    if (t.kind === 'pine') {
      ctx.moveTo(t.x - 14 + sway, t.y - 12);
      ctx.lineTo(t.x + sway, t.y - 44);
      ctx.lineTo(t.x + 14 + sway, t.y - 12);
    } else {
      ctx.arc(t.x - 6 + sway, t.y - 28, 12, 0, 6.29);
    }
    ctx.fill();
    // HP ticks while being chopped.
    if (t.hp < t.maxHp) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(t.x - 14, t.y - 62, 28, 5);
      ctx.fillStyle = '#ffcf4d'; ctx.fillRect(t.x - 13, t.y - 61, 26 * (t.hp / t.maxHp), 3);
    }
  }

  function drawRock(ctx, rk) {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(rk.x + 3, rk.y + rk.size * 0.45, rk.size * 0.9, rk.size * 0.35, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#8d949e';
    ctx.beginPath(); ctx.ellipse(rk.x, rk.y, rk.size, rk.size * 0.72, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#aab1ba';
    ctx.beginPath(); ctx.ellipse(rk.x - rk.size * 0.25, rk.y - rk.size * 0.28, rk.size * 0.55, rk.size * 0.4, 0, 0, 6.29); ctx.fill();
    if (rk.hp < rk.maxHp) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(rk.x - 14, rk.y - rk.size - 12, 28, 5);
      ctx.fillStyle = '#ffcf4d'; ctx.fillRect(rk.x - 13, rk.y - rk.size - 11, 26 * (rk.hp / rk.maxHp), 3);
    }
  }

  function drawBush(ctx, b, time) {
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath(); ctx.ellipse(b.x + 2, b.y + 8, 18, 6, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#2f6b2a';
    ctx.beginPath(); ctx.arc(b.x, b.y, 15, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#3f8a3a';
    ctx.beginPath(); ctx.arc(b.x - 6, b.y - 5, 9, 0, 6.29); ctx.arc(b.x + 7, b.y - 3, 8, 0, 6.29); ctx.fill();
    for (var i = 0; i < b.berries; i++) {
      var a = time * 0.8 + i * 2.4;
      ctx.fillStyle = '#e63950';
      ctx.beginPath(); ctx.arc(b.x + Math.cos(a) * 9, b.y + Math.sin(a) * 6 - 2, 3.4, 0, 6.29); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.beginPath(); ctx.arc(b.x + Math.cos(a) * 9 - 1, b.y + Math.sin(a) * 6 - 3, 1.2, 0, 6.29); ctx.fill();
    }
  }

  function drawFiber(ctx, f, time) {
    ctx.strokeStyle = '#c9b458';
    ctx.lineWidth = 2;
    for (var i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(f.x + i * 5, f.y + 6);
      ctx.quadraticCurveTo(f.x + i * 7 + Math.sin(time * 2 + i) * 3, f.y - 8, f.x + i * 6, f.y - 16);
      ctx.stroke();
    }
  }

  function drawCampfire(ctx, f, time) {
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(f.x, f.y + 8, 26, 9, 0, 0, 6.29); ctx.fill();
    // Stone ring.
    ctx.fillStyle = '#7d838c';
    for (var i = 0; i < 7; i++) {
      var a = i / 7 * 6.28;
      ctx.beginPath(); ctx.arc(f.x + Math.cos(a) * 20, f.y + Math.sin(a) * 10, 5, 0, 6.29); ctx.fill();
    }
    // Logs.
    ctx.strokeStyle = '#6b4a26'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(f.x - 12, f.y + 4); ctx.lineTo(f.x + 12, f.y - 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(f.x + 12, f.y + 4); ctx.lineTo(f.x - 12, f.y - 2); ctx.stroke();
    // Flame.
    var fl = 1 + Math.sin(time * 11) * 0.15 + Math.sin(time * 23) * 0.08;
    ctx.fillStyle = '#ff7b24';
    ctx.beginPath();
    ctx.moveTo(f.x - 9, f.y);
    ctx.quadraticCurveTo(f.x - 10, f.y - 22 * fl, f.x, f.y - 30 * fl);
    ctx.quadraticCurveTo(f.x + 10, f.y - 22 * fl, f.x + 9, f.y);
    ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.moveTo(f.x - 5, f.y);
    ctx.quadraticCurveTo(f.x - 5, f.y - 13 * fl, f.x, f.y - 19 * fl);
    ctx.quadraticCurveTo(f.x + 5, f.y - 13 * fl, f.x + 5, f.y);
    ctx.fill();
  }

  function drawFence(ctx, f) {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(f.x - 18, f.y + 4, 36, 5);
    ctx.fillStyle = '#8a6a3d';
    ctx.fillRect(f.x - 20, f.y - 12, 40, 7);
    ctx.fillRect(f.x - 20, f.y + 2, 40, 7);
    ctx.fillStyle = '#6b4a26';
    ctx.fillRect(f.x - 18, f.y - 16, 5, 26);
    ctx.fillRect(f.x + 13, f.y - 16, 5, 26);
    if (f.hp < f.maxHp) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(f.x - 14, f.y - 24, 28, 4);
      ctx.fillStyle = '#ffcf4d'; ctx.fillRect(f.x - 13, f.y - 23, 26 * (f.hp / f.maxHp), 2);
    }
  }

  function drawPlayer(ctx, p, time) {
    var bob = Math.sin(time * 9) * 1.5;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y + 12, 13, 5, 0, 0, 6.29); ctx.fill();
    // Body (green tunic).
    ctx.fillStyle = '#3f7a44';
    ctx.beginPath(); ctx.arc(p.x, p.y + 2 + bob * 0.3, 12, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#356b39';
    ctx.fillRect(p.x - 12, p.y + 2, 24, 8);
    // Head + red cap.
    ctx.fillStyle = '#f2c79b';
    ctx.beginPath(); ctx.arc(p.x, p.y - 10 + bob * 0.3, 9, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#c0392b';
    ctx.beginPath(); ctx.arc(p.x, p.y - 12 + bob * 0.3, 9, Math.PI, 0); ctx.fill();
    ctx.fillRect(p.x - 9, p.y - 13 + bob * 0.3, 18, 3);
    // Eyes toward facing.
    var ex = Math.cos(p.facing) * 3, ey = Math.sin(p.facing) * 2;
    ctx.fillStyle = '#222';
    ctx.beginPath(); ctx.arc(p.x - 3 + ex, p.y - 10 + ey + bob * 0.3, 1.6, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(p.x + 3 + ex, p.y - 10 + ey + bob * 0.3, 1.6, 0, 6.29); ctx.fill();
    // Axe in hand, swings with the swing timer.
    var swingA = p.swing > 0 ? Math.sin((1 - p.swing / 0.32) * Math.PI) * 1.6 : 0;
    var ax = p.x + Math.cos(p.facing) * 16, ay = p.y + Math.sin(p.facing) * 14;
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(p.facing + swingA - 0.6);
    ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(10, -2); ctx.stroke();
    ctx.fillStyle = p.axeLevel === 2 ? '#b8c4cc' : '#9aa0a8';
    ctx.beginPath(); ctx.moveTo(10, -8); ctx.lineTo(18, -3); ctx.lineTo(10, 2); ctx.closePath(); ctx.fill();
    ctx.restore();
    // Torch glow handled by the light pass; draw the torch flame.
    if (p.torch) {
      var tx = p.x - Math.cos(p.facing) * 14, ty = p.y - Math.sin(p.facing) * 10;
      ctx.fillStyle = '#ff9b24';
      ctx.beginPath(); ctx.arc(tx, ty - 6, 5 + Math.sin(time * 13) * 1.2, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#ffd23e';
      ctx.beginPath(); ctx.arc(tx, ty - 6, 2.6, 0, 6.29); ctx.fill();
    }
    // Gather progress ring.
    if (p.gather) {
      var frac = p.gather.t / p.gather.dur;
      ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(p.x, p.y - 26, 12, 0, 6.29); ctx.stroke();
      ctx.strokeStyle = '#ffcf4d';
      ctx.beginPath(); ctx.arc(p.x, p.y - 26, 12, -Math.PI / 2, -Math.PI / 2 + frac * 6.28); ctx.stroke();
    }
  }

  function drawWolf(ctx, w, time) {
    var run = Math.sin(time * 12 + w.ph) * 2;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(w.x, w.y + 9, 16, 6, 0, 0, 6.29); ctx.fill();
    // Tail.
    ctx.strokeStyle = '#6f7680'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(w.x - 14, w.y); ctx.quadraticCurveTo(w.x - 24, w.y - 6 + run, w.x - 20, w.y - 12); ctx.stroke();
    // Body.
    ctx.fillStyle = '#7d838d';
    ctx.beginPath(); ctx.ellipse(w.x, w.y, 16, 9, 0, 0, 6.29); ctx.fill();
    // Head.
    var face = Math.atan2(global.__emberPlayerY - w.y, global.__emberPlayerX - w.x);
    var hx = w.x + Math.cos(face) * 14, hy = w.y + Math.sin(face) * 8;
    ctx.fillStyle = '#878d97';
    ctx.beginPath(); ctx.arc(hx, hy, 8, 0, 6.29); ctx.fill();
    // Ears.
    ctx.fillStyle = '#6f7680';
    ctx.beginPath(); ctx.moveTo(hx - 5, hy - 6); ctx.lineTo(hx - 7, hy - 13); ctx.lineTo(hx - 1, hy - 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(hx + 5, hy - 6); ctx.lineTo(hx + 7, hy - 13); ctx.lineTo(hx + 1, hy - 7); ctx.fill();
    // Snout + red eyes.
    ctx.fillStyle = '#5d636d';
    ctx.beginPath(); ctx.arc(hx + Math.cos(face) * 6, hy + Math.sin(face) * 4, 3.4, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ff2e2e';
    ctx.beginPath(); ctx.arc(hx - 2, hy - 3, 1.8, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(hx + 3, hy - 4, 1.8, 0, 6.29); ctx.fill();
    // HP bar when hurt.
    if (w.hp < w.maxHp) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(w.x - 13, w.y - 22, 26, 4);
      ctx.fillStyle = '#ff5a4e'; ctx.fillRect(w.x - 12, w.y - 21, 24 * (w.hp / w.maxHp), 2);
    }
    // "!" when about to bite.
    if (w.state === 'chase' && w.attackCd <= 0.15) {
      ctx.fillStyle = '#ff2e2e';
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', w.x, w.y - 28);
    }
  }

  function drawRabbit(ctx, r, time) {
    var hop = Math.sin(time * 10 + r.x) * 1.5;
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath(); ctx.ellipse(r.x, r.y + 6, 8, 3, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#f2f0e8';
    ctx.beginPath(); ctx.ellipse(r.x, r.y + hop * 0.3, 8, 6, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#e8e4d8';
    ctx.beginPath(); ctx.ellipse(r.x - 5, r.y - 6 + hop * 0.3, 2.4, 5, -0.3, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.ellipse(r.x - 1, r.y - 6 + hop * 0.3, 2.4, 5, 0.3, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#c0392b';
    ctx.beginPath(); ctx.arc(r.x + 5, r.y - 1 + hop * 0.3, 1.2, 0, 6.29); ctx.fill();
  }

  function drawParticles(ctx, world, cam) {
    for (var i = 0; i < world.particles.length; i++) {
      var p = world.particles[i];
      var a = Math.max(0, p.life / p.max);
      if (p.kind === 'smoke') {
        ctx.fillStyle = 'rgba(200,200,200,' + (a * 0.4).toFixed(2) + ')';
      } else if (p.kind === 'hit') {
        ctx.fillStyle = 'rgba(255,220,90,' + a.toFixed(2) + ')';
      } else if (p.kind === 'stone') {
        ctx.fillStyle = 'rgba(170,175,185,' + a.toFixed(2) + ')';
      } else {
        ctx.fillStyle = 'rgba(200,150,80,' + a.toFixed(2) + ')';
      }
      ctx.fillRect(p.x - cam.x - p.size / 2, p.y - cam.y - p.size / 2, p.size, p.size);
    }
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (var j = 0; j < world.floaters.length; j++) {
      var f = world.floaters[j];
      ctx.globalAlpha = Math.max(0, f.life / f.max);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x - cam.x, f.y - cam.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawLight(ctx, G, cam, dl) {
    if (!lightCanvas) {
      lightCanvas = document.createElement('canvas');
      lightCanvas.width = VW; lightCanvas.height = VH;
    }
    var l = lightCanvas.getContext('2d');
    l.clearRect(0, 0, VW, VH);
    l.globalCompositeOperation = 'source-over';
    var dark = dl.darkness;
    if (G.world.rain > 0) dark = Math.min(0.92, dark + 0.08);
    l.fillStyle = 'rgba(6,8,24,' + dark.toFixed(2) + ')';
    l.fillRect(0, 0, VW, VH);
    // Cut light holes.
    l.globalCompositeOperation = 'destination-out';
    function hole(x, y, r, strength) {
      var g = l.createRadialGradient(x, y, 4, x, y, r);
      g.addColorStop(0, 'rgba(0,0,0,' + strength + ')');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      l.fillStyle = g;
      l.beginPath(); l.arc(x, y, r, 0, 6.29); l.fill();
    }
    var p = G.player;
    var px = p.x - cam.x, py = p.y - cam.y;
    hole(px, py, p.torch ? 150 : 95, 0.95);
    for (var i = 0; i < G.world.campfires.length; i++) {
      var f = G.world.campfires[i];
      hole(f.x - cam.x, f.y - cam.y, 235, 0.97);
    }
    ctx.drawImage(lightCanvas, 0, 0);
    // Warm glow around fires (additive, subtle).
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var j = 0; j < G.world.campfires.length; j++) {
      var f2 = G.world.campfires[j];
      var fx = f2.x - cam.x, fy = f2.y - cam.y;
      var g2 = ctx.createRadialGradient(fx, fy, 4, fx, fy, 150);
      g2.addColorStop(0, 'rgba(255,140,40,0.20)');
      g2.addColorStop(1, 'rgba(255,140,40,0)');
      ctx.fillStyle = g2;
      ctx.beginPath(); ctx.arc(fx, fy, 150, 0, 6.29); ctx.fill();
    }
    ctx.restore();
  }

  // Red eye-glint for every wolf after the night darkness: the threat
  // must read in the dark even outside the torch light.
  function drawWolfEyes(ctx, G, cam, dl) {
    if (dl.darkness < 0.3) return;
    ctx.save();
    ctx.shadowColor = '#ff2e2e';
    ctx.shadowBlur = 9;
    ctx.fillStyle = '#ff4040';
    for (var i = 0; i < G.world.wolves.length; i++) {
      var w = G.world.wolves[i];
      var x = w.x - cam.x, y = w.y - cam.y - 3;
      ctx.beginPath(); ctx.arc(x - 4, y, 2.4, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 4, y, 2.4, 0, 6.29); ctx.fill();
    }
    ctx.restore();
  }

  function drawSkyTint(ctx, dl) {
    var t = global.__emberTime || 0.3;
    var color = null, alpha = 0;
    if (t >= 0.0 && t < 0.08) { color = '255,150,60'; alpha = 0.10; } // dawn
    else if (t >= 0.44 && t < 0.54) { color = '255,110,60'; alpha = 0.12; } // dusk
    else if (t >= 0.54) { color = '40,60,140'; alpha = 0.08; } // night blue
    if (color) {
      ctx.fillStyle = 'rgba(' + color + ',' + alpha + ')';
      ctx.fillRect(0, 0, VW, VH);
    }
  }

  function drawRain(ctx, G, time) {
    if (G.world.rain <= 0) return;
    ctx.strokeStyle = 'rgba(180,200,230,0.35)';
    ctx.lineWidth = 1;
    var r = W.rng(99);
    for (var i = 0; i < 70; i++) {
      var x = (r() * VW + time * 160) % VW;
      var y = (r() * VH + time * 420) % VH;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 12); ctx.stroke();
    }
  }

  function drawFireflies(ctx, G, time) {
    var dl = W.daylight(G.world.time);
    if (!dl.isNight) return;
    for (var i = 0; i < 14; i++) {
      var x = (Math.sin(i * 12.9898 + time * 0.24) * 0.5 + 0.5) * VW;
      var y = (Math.sin(i * 78.233 + time * 0.31) * 0.5 + 0.5) * VH * 0.7;
      var tw = 0.4 + 0.6 * Math.abs(Math.sin(time * 2 + i));
      ctx.fillStyle = 'rgba(190,255,120,' + (tw * 0.8).toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(x, y, 2, 0, 6.29); ctx.fill();
    }
  }

  function drawHUD(ctx, G) {
    var p = G.player, w = G.world;
    var dl = W.daylight(w.time);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    // Top-left panel: health + hunger.
    ctx.fillStyle = 'rgba(20,26,16,0.72)';
    rr(ctx, 12, 10, 250, 64, 8); ctx.fill();
    ctx.strokeStyle = '#6b7a52'; ctx.lineWidth = 1.5; rr(ctx, 12, 10, 250, 64, 8); ctx.stroke();
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillStyle = '#ff6b5e';
    ctx.fillText('♥ HP', 22, 30);
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; rr(ctx, 62, 18, 186, 14, 7); ctx.fill();
    ctx.fillStyle = p.hp < 30 ? '#ff2e2e' : '#e63950';
    rr(ctx, 63, 19, 184 * (p.hp / p.maxHp), 12, 6); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(Math.ceil(p.hp) + '', 252, 30);
    ctx.fillStyle = '#ff9b3d';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('🍗 Hunger', 22, 58);
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; rr(ctx, 92, 46, 156, 14, 7); ctx.fill();
    ctx.fillStyle = p.hunger < 25 ? '#ff2e2e' : '#ff9b3d';
    rr(ctx, 93, 47, 154 * (p.hunger / p.maxHunger), 12, 6); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(Math.ceil(p.hunger) + '', 252, 58);
    // Top-center: day + clock.
    ctx.fillStyle = 'rgba(20,26,16,0.72)';
    rr(ctx, 500, 10, 280, 40, 8); ctx.fill();
    ctx.strokeStyle = '#6b7a52'; rr(ctx, 500, 10, 280, 40, 8); ctx.stroke();
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DAY ' + w.day + '  ·  ' + dl.label, 640, 28);
    // Sun/moon arc.
    var arcX = 640, arcY = 46;
    ctx.strokeStyle = '#8a9a7a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(arcX, arcY + 8, 26, Math.PI, 0); ctx.stroke();
    var phase = w.time < 0.5 ? w.time / 0.5 : (w.time - 0.5) / 0.5;
    var sunA = Math.PI * (1 - phase);
    var bx = arcX + Math.cos(sunA) * 26, by = arcY + 8 - Math.sin(sunA) * 22;
    ctx.fillStyle = dl.isNight ? '#e8e8f8' : '#ffd23e';
    ctx.beginPath(); ctx.arc(bx, by, 7, 0, 6.29); ctx.fill();
    ctx.fillStyle = dl.isNight ? '#c9a2ff' : '#ffd23e';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText(dl.isNight ? '☾ NIGHT — wolves hunt' : '☀ DAY — gather & build', 640, 68);
    // Top-right: score.
    ctx.fillStyle = 'rgba(20,26,16,0.72)';
    rr(ctx, 1010, 10, 258, 64, 8); ctx.fill();
    ctx.strokeStyle = '#6b7a52'; rr(ctx, 1010, 10, 258, 64, 8); ctx.stroke();
    ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Survived: ' + (w.day - 1) + ' day' + (w.day - 1 === 1 ? '' : 's'), 1022, 30);
    ctx.fillStyle = '#cfd6de'; ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('Gathered ' + w.gatheredTotal + '  ·  Wolves slain ' + w.wolvesSlain, 1022, 50);
    ctx.fillText('Crafted ' + w.craftedTotal + (w.rain > 0 ? '  ·  🌧 rain' : ''), 1022, 66);
    // Bottom: inventory bar.
    var slotW = 64, gap = 8, totalW = 6 * slotW + 5 * gap;
    var startX = (VW - totalW) / 2, y0 = VH - 62;
    ctx.fillStyle = 'rgba(20,26,16,0.72)';
    rr(ctx, startX - 10, y0 - 8, totalW + 20, 58, 8); ctx.fill();
    for (var i = 0; i < 6; i++) {
      var item = E.SLOT_ORDER[i];
      var sx = startX + i * (slotW + gap);
      var sel = p.selected === i;
      ctx.fillStyle = sel ? 'rgba(255,210,77,0.35)' : 'rgba(60,70,50,0.85)';
      rr(ctx, sx, y0, slotW, 44, 6); ctx.fill();
      ctx.strokeStyle = sel ? '#ffd24d' : '#6b7a52';
      ctx.lineWidth = sel ? 2.5 : 1.2;
      rr(ctx, sx, y0, slotW, 44, 6); ctx.stroke();
      ctx.fillStyle = E.SLOT_COLOR[item];
      ctx.beginPath(); ctx.arc(sx + 14, y0 + 14, 7, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('×' + (p.inv[item] || 0), sx + 26, y0 + 18);
      ctx.fillStyle = '#cfd6de'; ctx.font = '10px system-ui, sans-serif';
      ctx.fillText(E.SLOT_LABEL[item], sx + 4, y0 + 36);
      ctx.fillStyle = '#8a9a7a'; ctx.font = '9px system-ui, sans-serif';
      ctx.fillText('[' + (i + 1) + ']', sx + 4, y0 + 10);
    }
    // Gather hint near the player.
    if (!p.gather) {
      var node = E.nearestNode(G);
      if (node) {
        var label = node.kind === 'tree' ? 'E — Chop tree' : node.kind === 'rock' ? 'E — Mine stone' : node.kind === 'bush' ? 'E — Pick berries' : 'E — Pull fiber';
        ctx.fillStyle = 'rgba(20,26,16,0.8)';
        var tw = ctx.measureText(label).width + 18;
        rr(ctx, (VW - tw) / 2, VH - 118, tw, 24, 6); ctx.fill();
        ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 13px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(label, VW / 2, VH - 101);
      }
    }
    // Cook hint.
    var fireNear = false;
    for (var k = 0; k < w.campfires.length; k++) {
      if (W.dist(p.x, p.y, w.campfires[k].x, w.campfires[k].y) < 90) fireNear = true;
    }
    if (fireNear && (p.inv.meat || 0) > 0) {
      ctx.fillStyle = 'rgba(20,26,16,0.8)';
      rr(ctx, (VW - 260) / 2, VH - 148, 260, 24, 6); ctx.fill();
      ctx.fillStyle = '#ffb35a'; ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('E — Cook raw meat at the fire', VW / 2, VH - 131);
    }
    // Wolf off-screen arrows (danger before it arrives).
    ctx.textAlign = 'center';
    for (var wi = 0; wi < w.wolves.length; wi++) {
      var wolf = w.wolves[wi];
      var wx = wolf.x - G.cam.x, wy = wolf.y - G.cam.y;
      if (wx < -20 || wx > VW + 20 || wy < -20 || wy > VH + 20) {
        var ax = Math.max(24, Math.min(VW - 24, wx));
        var ay = Math.max(80, Math.min(VH - 80, wy));
        ctx.fillStyle = '#ff2e2e';
        ctx.font = 'bold 18px system-ui, sans-serif';
        ctx.fillText('⚠', ax, ay);
        ctx.font = 'bold 10px system-ui, sans-serif';
        ctx.fillText('WOLF', ax, ay + 14);
      }
    }
    // Toasts.
    ctx.textAlign = 'center';
    for (var ti = 0; ti < G.toasts.length; ti++) {
      var t = G.toasts[ti];
      ctx.globalAlpha = Math.min(1, t.life / 0.8);
      ctx.fillStyle = t.color;
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.fillText(t.text, VW / 2, 92 + ti * 20);
    }
    ctx.globalAlpha = 1;
    // Low-HP vignette.
    if (p.hp < 30) {
      var pulse = 0.18 + 0.12 * Math.sin(global.__emberTime * 5);
      var vg = ctx.createRadialGradient(VW / 2, VH / 2, VH * 0.35, VW / 2, VH / 2, VW * 0.62);
      vg.addColorStop(0, 'rgba(255,0,0,0)');
      vg.addColorStop(1, 'rgba(255,0,0,' + pulse.toFixed(2) + ')');
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, VW, VH);
    }
    if (G.shake > 0) {
      ctx.fillStyle = 'rgba(255,0,0,0.08)';
      ctx.fillRect(0, 0, VW, VH);
    }
    // Craft menu.
    if (G.craftOpen) drawCraftMenu(ctx, G);
    // Controls hint, bottom-right (hidden while the craft menu is open).
    if (!G.craftOpen) {
      ctx.fillStyle = 'rgba(20,26,16,0.6)';
      ctx.font = '11px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('WASD move · E gather · C craft · F eat · Shift sprint · P pause', VW - 12, VH - 70);
    }
    ctx.textAlign = 'left';
  }

  function drawCraftMenu(ctx, G) {
    var p = G.player;
    var x0 = VW - 330, y0 = 84, w = 318;
    var h = 46 + E.RECIPES.length * 62;
    ctx.fillStyle = 'rgba(24,30,18,0.92)';
    rr(ctx, x0, y0, w, h, 10); ctx.fill();
    ctx.strokeStyle = '#a9713d'; ctx.lineWidth = 2; rr(ctx, x0, y0, w, h, 10); ctx.stroke();
    ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('🔨 CRAFT — click to build', x0 + 14, y0 + 26);
    ctx.fillStyle = '#8a9a7a'; ctx.font = '11px system-ui, sans-serif';
    ctx.fillText('C closes · resources are spent on craft', x0 + 14, y0 + 42);
    G.menuRects = [];
    for (var i = 0; i < E.RECIPES.length; i++) {
      var r = E.RECIPES[i];
      var ry = y0 + 50 + i * 62;
      var afford = true;
      for (var k in r.cost) if ((p.inv[k] || 0) < r.cost[k]) afford = false;
      if ((r.id === 'axe' && p.axeLevel === 2) || (r.id === 'torch' && p.torch)) afford = false;
      ctx.fillStyle = afford ? 'rgba(90,110,60,0.85)' : 'rgba(60,60,55,0.85)';
      rr(ctx, x0 + 10, ry, w - 20, 54, 6); ctx.fill();
      ctx.strokeStyle = afford ? '#8ac6ff' : '#555';
      rr(ctx, x0 + 10, ry, w - 20, 54, 6); ctx.stroke();
      ctx.fillStyle = afford ? '#fff' : '#999';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText(r.name, x0 + 20, ry + 18);
      var costText = Object.keys(r.cost).map(function (ck) { return (p.inv[ck] || 0) + '/' + r.cost[ck] + ' ' + E.SLOT_LABEL[ck]; }).join('  ');
      ctx.fillStyle = afford ? '#ffd24d' : '#ff8a7a';
      ctx.font = '12px system-ui, sans-serif';
      ctx.fillText(costText, x0 + 20, ry + 36);
      ctx.fillStyle = '#cfd6de'; ctx.font = '11px system-ui, sans-serif';
      ctx.fillText(r.desc, x0 + 20, ry + 50);
      G.menuRects.push({ x: x0 + 10, y: ry, w: w - 20, h: 54, id: r.id });
    }
  }

  function drawTitle(ctx, G) {
    ctx.fillStyle = 'rgba(8,14,8,0.82)';
    ctx.fillRect(0, 0, VW, VH);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffb35a';
    ctx.font = 'bold 64px Georgia, serif';
    ctx.fillText('EMBERFALL', VW / 2, 130);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'italic 20px Georgia, serif';
    ctx.fillText('Survive the wilds. Feed the fire.', VW / 2, 168);
    ctx.fillStyle = '#cfd6de';
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText('Gather wood, stone and berries by day. Craft a campfire, raise fences, light a torch.', VW / 2, 210);
    ctx.fillText('When night falls the wolves come — and they are hungry too.', VW / 2, 234);
    ctx.fillStyle = '#8ae6a0';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText('▶  CLICK TO PLAY', VW / 2, 292);
    ctx.fillStyle = '#8a9a7a';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText('WASD move · Mouse aim · Click / E gather & fight · C craft · F eat berry · Shift sprint', VW / 2, 330);
    ctx.fillText('Eat to keep hunger up. Hunger at zero drains health. Cook raw meat at a campfire.', VW / 2, 352);
    var best = 0;
    try { best = Number(window.localStorage.getItem('emberfall_best') || 0); } catch (e) { best = 0; }
    if (best > 0) {
      ctx.fillStyle = '#ffd24d';
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.fillText('Best run: ' + best + ' day' + (best === 1 ? '' : 's') + ' survived', VW / 2, 388);
    }
    ctx.textAlign = 'left';
  }

  function drawGameOver(ctx, G) {
    ctx.fillStyle = 'rgba(10,6,6,0.78)';
    ctx.fillRect(0, 0, VW, VH);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff5a4e';
    ctx.font = 'bold 44px Georgia, serif';
    ctx.fillText('THE WILD CLAIMS YOU', VW / 2, 150);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = '20px system-ui, sans-serif';
    var w = G.world;
    ctx.fillText('You survived ' + (w.day - 1) + ' day' + (w.day - 1 === 1 ? '' : 's') + ' · gathered ' + w.gatheredTotal + ' · slew ' + w.wolvesSlain + ' wolves', VW / 2, 200);
    ctx.fillStyle = '#cfd6de';
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText('The fire is out. The wolves eat well tonight.', VW / 2, 240);
    ctx.fillStyle = '#8ae6a0';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText('Press R — try again', VW / 2, 300);
    ctx.textAlign = 'left';
  }

  function render(G) {
    var ctx = G.ctx;
    var world = G.world;
    global.__emberTime = G.time;
    global.__emberPlayerX = G.player.x;
    global.__emberPlayerY = G.player.y;
    ctx.save();
    if (G.shake > 0) {
      ctx.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake);
    }
    var cam = G.cam;
    // Background.
    ctx.drawImage(ensureBackground(world), -cam.x, -cam.y);
    // Lake.
    ctx.fillStyle = '#3d7ab8';
    ctx.beginPath(); ctx.ellipse(world.lake.x - cam.x, world.lake.y - cam.y, world.lake.rx, world.lake.ry, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(120,180,230,0.5)';
    ctx.beginPath(); ctx.ellipse(world.lake.x - cam.x - 30, world.lake.y - cam.y - 25, world.lake.rx * 0.6, world.lake.ry * 0.5, 0, 0, 6.29); ctx.fill();
    // Clouds (soft shadows drifting over the ground).
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    for (var ci = 0; ci < world.clouds.length; ci++) {
      var c = world.clouds[ci];
      ctx.beginPath();
      ctx.ellipse(c.x - cam.x, c.y - cam.y, c.s, c.s * 0.35, 0, 0, 6.29);
      ctx.fill();
    }
    // Ground items.
    for (var bi = 0; bi < world.bushes.length; bi++) drawBush(ctx, Object.assign({}, world.bushes[bi], { x: world.bushes[bi].x - cam.x, y: world.bushes[bi].y - cam.y }), G.time);
    for (var fi = 0; fi < world.fibers.length; fi++) {
      var f0 = world.fibers[fi];
      ctx.save(); ctx.translate(-cam.x, -cam.y);
      drawFiber(ctx, f0, G.time);
      ctx.restore();
    }
    // Y-sorted drawables: trees, rocks, fences, campfires, creatures, player.
    var items = [];
    var i;
    for (i = 0; i < world.trees.length; i++) items.push({ y: world.trees[i].y, kind: 'tree', o: world.trees[i] });
    for (i = 0; i < world.rocks.length; i++) items.push({ y: world.rocks[i].y, kind: 'rock', o: world.rocks[i] });
    for (i = 0; i < world.fences.length; i++) items.push({ y: world.fences[i].y, kind: 'fence', o: world.fences[i] });
    for (i = 0; i < world.campfires.length; i++) items.push({ y: world.campfires[i].y, kind: 'fire', o: world.campfires[i] });
    for (i = 0; i < world.rabbits.length; i++) items.push({ y: world.rabbits[i].y, kind: 'rabbit', o: world.rabbits[i] });
    for (i = 0; i < world.wolves.length; i++) items.push({ y: world.wolves[i].y, kind: 'wolf', o: world.wolves[i] });
    items.push({ y: G.player.y, kind: 'player', o: G.player });
    items.sort(function (a, b) { return a.y - b.y; });
    for (var it = 0; it < items.length; it++) {
      var d = items[it];
      ctx.save();
      ctx.translate(-cam.x, -cam.y);
      if (d.kind === 'tree') drawTree(ctx, d.o, G.time);
      else if (d.kind === 'rock') drawRock(ctx, d.o);
      else if (d.kind === 'fence') drawFence(ctx, d.o);
      else if (d.kind === 'fire') drawCampfire(ctx, d.o, G.time);
      else if (d.kind === 'rabbit') drawRabbit(ctx, d.o, G.time);
      else if (d.kind === 'wolf') drawWolf(ctx, d.o, G.time);
      else if (d.kind === 'player') drawPlayer(ctx, d.o, G.time);
      ctx.restore();
    }
    drawParticles(ctx, world, cam);
    ctx.restore();
    // Sky tint + night light + weather, over the world but under the HUD.
    var dl = W.daylight(world.time);
    drawSkyTint(ctx, dl);
    if (dl.darkness > 0.02) drawLight(ctx, G, cam, dl);
    drawWolfEyes(ctx, G, cam, dl);
    drawFireflies(ctx, G, G.time);
    drawRain(ctx, G, G.time);
    drawHUD(ctx, G);
    if (G.state === 'title') drawTitle(ctx, G);
    if (G.state === 'gameover') drawGameOver(ctx, G);
    if (G.paused && G.state === 'playing') {
      ctx.fillStyle = 'rgba(8,14,8,0.6)';
      ctx.fillRect(0, 0, VW, VH);
      ctx.fillStyle = '#ffe9a8';
      ctx.font = 'bold 34px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED', VW / 2, VH / 2);
      ctx.textAlign = 'left';
    }
  }

  global.EmberRender = { render: render, VW: VW, VH: VH };
})(typeof window !== 'undefined' ? window : this);
