// input.js — keyboard + mouse state for EMBERFALL. One job: read input.
(function (global) {
  'use strict';

  var keys = {};
  var mouse = { x: 640, y: 240, worldX: 640, worldY: 240, down: false, clicked: false, rightClicked: false };
  var pressed = {}; // edge-triggered keys, consumed by the game each frame

  var HANDLED = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '];

  function onKeyDown(e) {
    if (HANDLED.indexOf(e.key) >= 0) e.preventDefault();
    if (!e.repeat) pressed[e.key.length === 1 ? e.key.toLowerCase() : e.key] = true;
    keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = true;
  }
  function onKeyUp(e) {
    keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = false;
  }
  function onMouseMove(e, canvas) {
    var r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
  }

  function init(canvas) {
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    canvas.addEventListener('mousemove', function (e) { onMouseMove(e, canvas); });
    canvas.addEventListener('mousedown', function (e) {
      onMouseMove(e, canvas);
      if (e.button === 0) { mouse.down = true; mouse.clicked = true; }
      if (e.button === 2) mouse.rightClicked = true;
    });
    window.addEventListener('mouseup', function (e) {
      if (e.button === 0) mouse.down = false;
    });
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    canvas.addEventListener('click', function (e) { onMouseMove(e, canvas); });
  }

  function wasPressed(key) {
    if (pressed[key]) { pressed[key] = false; return true; }
    return false;
  }
  function isDown(key) { return !!keys[key]; }
  function consumeClick() {
    var c = mouse.clicked; mouse.clicked = false; return c;
  }
  function consumeRightClick() {
    var c = mouse.rightClicked; mouse.rightClicked = false; return c;
  }
  function endFrame() {
    // Clear stale edge presses so a key held across frames fires once.
    for (var k in pressed) pressed[k] = false;
  }

  global.EmberInput = {
    init: init, keys: keys, mouse: mouse,
    wasPressed: wasPressed, isDown: isDown,
    consumeClick: consumeClick, consumeRightClick: consumeRightClick,
    endFrame: endFrame,
  };
})(typeof window !== 'undefined' ? window : this);
