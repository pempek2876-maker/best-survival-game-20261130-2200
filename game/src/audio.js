// audio.js — tiny WebAudio synth for EMBERFALL. No audio files, no network.
(function (global) {
  'use strict';

  var ctx = null;
  var muted = false;
  var master = null;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.25;
      master.connect(ctx.destination);
      return true;
    } catch (e) { return false; }
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted || !ensure()) return;
    try {
      var o = ctx.createOscillator();
      var g = ctx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), ctx.currentTime + dur);
      g.gain.setValueAtTime(vol || 0.5, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      o.connect(g); g.connect(master);
      o.start(); o.stop(ctx.currentTime + dur);
    } catch (e) { /* audio is best-effort */ }
  }

  function noise(dur, vol, low) {
    if (muted || !ensure()) return;
    try {
      var len = Math.floor(ctx.sampleRate * dur);
      var buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      var src = ctx.createBufferSource();
      src.buffer = buf;
      var f = ctx.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = low || 1200;
      var g = ctx.createGain(); g.gain.value = vol || 0.4;
      src.connect(f); f.connect(g); g.connect(master);
      src.start();
    } catch (e) { /* audio is best-effort */ }
  }

  var SFX = {
    chop: function () { noise(0.09, 0.5, 900); tone(180, 0.07, 'square', 0.25, 90); },
    pickup: function () { tone(660, 0.09, 'sine', 0.4, 990); },
    eat: function () { tone(420, 0.08, 'sine', 0.4, 620); tone(560, 0.1, 'sine', 0.35, 760); },
    craft: function () { tone(520, 0.1, 'triangle', 0.45); setTimeout(function () { tone(780, 0.14, 'triangle', 0.45); }, 90); },
    build: function () { noise(0.16, 0.5, 700); tone(220, 0.12, 'triangle', 0.4, 330); },
    hurt: function () { tone(220, 0.25, 'sawtooth', 0.5, 70); noise(0.12, 0.3, 500); },
    wolfHit: function () { noise(0.1, 0.45, 1500); tone(300, 0.08, 'square', 0.3, 140); },
    howl: function () { tone(380, 0.9, 'sine', 0.22, 620); setTimeout(function () { tone(520, 0.7, 'sine', 0.16, 300); }, 250); },
    dawn: function () { [523, 659, 784].forEach(function (f, i) { setTimeout(function () { tone(f, 0.35, 'triangle', 0.35); }, i * 120); }); },
    night: function () { tone(196, 0.5, 'sine', 0.3, 130); tone(147, 0.7, 'sine', 0.22, 98); },
    fire: function () { noise(0.35, 0.12, 400); },
    death: function () { tone(330, 0.9, 'sawtooth', 0.4, 55); },
  };

  function play(name) { if (SFX[name]) SFX[name](); }
  function toggleMute() { muted = !muted; return muted; }

  global.EmberAudio = { play: play, toggleMute: toggleMute, ensure: ensure };
})(typeof window !== 'undefined' ? window : this);
