// main.js — Moth & Lantern: boot + game loop + global GameState.
//
// Owns the single global GameState object. Runs requestAnimationFrame and
// draws, in order: scene background, Marlow, cat, hotspot highlights, the
// light cone (when lit), inventory strip, dialogue box (incl. win banner).
// Plain JavaScript, no libraries, no network. Canvas is fixed 1280x720.
//
// Other builders' modules are referenced only at call time through their
// globals (Scene, Character, Hotspots, Audio) so load order never matters
// here; main.js is the last script tag and boots after all of them load.

(function () {
  'use strict';

  var W = 1280;
  var H = 720;

  // The one global every module reads. `state` is the puzzle state machine:
  // 'intro' -> 'spectacles' -> 'wick' -> 'oil' -> 'lit'. Only puzzles.js
  // ever changes `state`. `inventory` holds item ids in acquisition order.
  // `flags` holds everything else the scene needs to draw deterministically.
  window.GameState = {
    state: 'intro',
    inventory: [], // e.g. ['spectacles'] — ids: spectacles, wick, oilcan, matchbox
    selected: null, // selected inventory item id, or null
    flags: {
      marlowClicks: 0, // intro clicks on Marlow (drives his 1st/2nd line)
      spectaclesTaken: false,
      oilcanTaken: false,
      matchboxTaken: false,
      lampOiled: false,
      wickFitted: false,
      earFlickUntil: 0, // ms timestamp; cat ear flicks while now < this
      flareUntil: 0, // ms timestamp; match-strike flash while now < this
      stagingLabels: null, // ?shot=cover: hotspot ids to label even unhovered
      forceHover: null, // ?shot=cover: hotspot id drawn as hovered
    },
    hovered: null, // hotspot id under the cursor, set by input.js
    mouse: { x: -1, y: -1 },
    time: 0, // ms since boot; scene/character read this for animation
    seed: 1, // from ?seed=; the game has no randomness, kept for the dossier
    shot: null, // active ?shot= preset name, or null for normal play
    won: false,
  };

  // Safe sound helper: audio.js is another builder's file; if it is absent
  // (or a call throws) the game must keep working silently.
  window.__sfx = function (name) {
    try {
      var A = window.Audio;
      if (A && typeof A[name] === 'function') A[name]();
    } catch (e) { /* sound is decoration, never fatal */ }
  };

  var canvas = null;
  var ctx = null;
  var started = false;

  function now() {
    return GameState.time;
  }

  function lampLit() {
    return GameState.state === 'lit';
  }

  // One frame. Every branch is guarded so a missing sibling module degrades
  // to a plainer frame instead of killing the loop.
  function frame(t) {
    // In ?shot= mode the frame is frozen at a fixed time so the same
    // shot + seed always renders the same pixels.
    if (GameState.shot) {
      GameState.time = 1000;
    } else {
      GameState.time = t;
    }

    if (window.Scene && typeof window.Scene.drawBackground === 'function') {
      window.Scene.drawBackground(ctx, lampLit());
    } else {
      ctx.fillStyle = '#16323a';
      ctx.fillRect(0, 0, W, H);
    }

    if (window.Character && typeof window.Character.drawMarlow === 'function') {
      window.Character.drawMarlow(ctx, GameState.state);
    }
    if (window.Character && typeof window.Character.drawCat === 'function') {
      window.Character.drawCat(ctx, now() < GameState.flags.earFlickUntil);
    }

    if (window.Hotspots && typeof window.Hotspots.drawHotspotHighlights === 'function') {
      var hovered = GameState.flags.forceHover || GameState.hovered;
      /* Coordinator integration: ?shot=cover also labels the shelf and
         window (flags.stagingLabels) even though they are not hovered. */
      if (GameState.flags.stagingLabels) {
        hovered = (hovered ? [hovered] : []).concat(GameState.flags.stagingLabels);
      }
      window.Hotspots.drawHotspotHighlights(ctx, hovered);
    }

    // Match-strike flare: 400 ms white-yellow flash at the lamp (x 740-960).
    if (now() < GameState.flags.flareUntil) {
      var f = (GameState.flags.flareUntil - now()) / 400;
      var g = ctx.createRadialGradient(850, 300, 10, 850, 300, 320);
      g.addColorStop(0, 'rgba(255,244,200,' + (0.95 * f) + ')');
      g.addColorStop(0.5, 'rgba(255,179,71,' + (0.55 * f) + ')');
      g.addColorStop(1, 'rgba(255,179,71,0)');
      ctx.fillStyle = g;
      ctx.fillRect(560, 0, 720, 620);
    }

    if (lampLit() && window.Scene && typeof window.Scene.drawLightCone === 'function') {
      window.Scene.drawLightCone(ctx);
    }

    if (window.Inventory && typeof window.Inventory.draw === 'function') {
      window.Inventory.draw(ctx);
    }
    if (window.Dialogue && typeof window.Dialogue.draw === 'function') {
      window.Dialogue.draw(ctx);
    }

    requestAnimationFrame(frame);
  }

  // Boot: find the canvas, wire input, apply any ?shot= staging, show the
  // opening line, and start the loop. Called once, from the last script tag.
  function boot() {
    if (started) return;
    started = true;

    canvas = document.getElementById('game');
    if (!canvas) return;
    ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (window.Input && typeof window.Input.init === 'function') {
      window.Input.init(canvas);
    }

    // Staging presets (?shot=cover|opening|wick|lit) set exact state,
    // inventory, Marlow and dialogue before the first frame.
    if (window.Shots && typeof window.Shots.applyShot === 'function') {
      window.Shots.applyShot();
    }

    // Normal play opens on Marlow's intro line (unless a shot already said
    // something). The line is instant on first paint; typing starts fresh.
    if (!GameState.shot && window.Dialogue && typeof window.Dialogue.say === 'function') {
      window.Dialogue.say('MARLOW',
        "Lamp's dead, lad. Forty years she's never gone dark on my watch — " +
        "and tonight of all nights, I've lost my spectacles. I can't see my own hands.");
    }

    requestAnimationFrame(frame);
  }

  // Expose boot for index.html; auto-boot when the DOM is already ready.
  window.MothLantern = { boot: boot, W: W, H: H };
  if (document.readyState !== 'loading') boot();
  else document.addEventListener('DOMContentLoaded', boot);
})();
