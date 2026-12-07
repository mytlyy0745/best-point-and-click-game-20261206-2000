// input.js — Moth & Lantern: mouse hover/click dispatch + keyboard.
//
// Owns all player input. Hit order on click:
//   1. "Play again" button (when won)
//   2. dialogue box (completes the typewriter)
//   3. inventory slots (select / deselect an item)
//   4. the spectacles glint sub-rect on the window sill (x 150-210, y 300-340)
//   5. hotspots, via hotspots.getHotspotAt — with a selected item that
//      resolves through puzzles.useItemOnHotspot, otherwise through
//      puzzles.clickHotspot.
// Hover updates GameState.hovered and the cursor label; Esc deselects.
// Every click answers within 100 ms: dispatch is synchronous, no walking.

(function () {
  'use strict';

  var canvas = null;

  // Spectacles glint sub-rect on the window sill (DESIGN §f, hotspot 3).
  var GLINT = { x0: 150, y0: 300, x1: 210, y1: 340 };

  function inRect(x, y, r) {
    return x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1;
  }

  // Convert a pointer event to 1280x720 canvas coordinates (the canvas may
  // be CSS-scaled by index.html).
  function toCanvas(e) {
    var r = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (1280 / r.width),
      y: (e.clientY - r.top) * (720 / r.height),
    };
  }

  /* getHotspotAt returns the hotspot OBJECT; the rest of the game
     (puzzles.js, label logic, GameState.hovered) works with string ids,
     so unwrap here — passing the object through made every hotspot
     click miss every string comparison in puzzles.js (QA B1). */
  function hotspotAt(x, y) {
    if (window.Hotspots && typeof window.Hotspots.getHotspotAt === 'function') {
      var h = window.Hotspots.getHotspotAt(x, y);
      return h ? h.id : null;
    }
    return null;
  }

  // Cursor label for a hotspot: hotspots.js owns the per-state label logic;
  // fall back to a plain name table if it is not loaded yet.
  function labelFor(id) {
    var g = window.GameState;
    if (window.Hotspots && typeof window.Hotspots.labelFor === 'function') {
      return window.Hotspots.labelFor(id, g.state, g.selected);
    }
    var fallback = {
      lamp: 'Look at the lamp', marlow: 'Talk to Marlow',
      window: 'Look out the window', shelf: 'Look at the shelf',
      desk: 'Look at the desk', cat: 'Pet the cat',
    };
    return fallback[id] || '';
  }

  function onMove(e) {
    var g = window.GameState;
    var p = toCanvas(e);
    g.mouse.x = p.x;
    g.mouse.y = p.y;

    // Inventory slots get a pointer cursor too; check them first.
    var slotItem = null;
    if (window.Inventory && typeof window.Inventory.slotAt === 'function') {
      slotItem = window.Inventory.slotAt(p.x, p.y);
    }
    if (slotItem) {
      g.hovered = null;
      canvas.style.cursor = 'pointer';
      canvas.title = slotItem.name;
      return;
    }

    var id = hotspotAt(p.x, p.y);
    // The glint is part of the window hotspot but deserves its own label.
    if (id === 'window' && !g.flags.spectaclesTaken && inRect(p.x, p.y, GLINT)) {
      g.hovered = 'window';
      canvas.style.cursor = 'pointer';
      canvas.title = 'Take the spectacles';
      return;
    }
    g.hovered = id;
    if (id) {
      canvas.style.cursor = 'pointer';
      canvas.title = labelFor(id);
    } else {
      canvas.style.cursor = 'default';
      canvas.title = '';
    }
  }

  function onClick(e) {
    var g = window.GameState;
    var p = toCanvas(e);
    var D = window.Dialogue;
    var P = window.Puzzles;

    // 1. "Play again" after winning.
    if (g.won && D && typeof D.playAgainRect === 'function') {
      var b = D.playAgainRect();
      if (inRect(p.x, p.y, { x0: b.x, y0: b.y, x1: b.x + b.w, y1: b.y + b.h })) {
        if (P) P.resetGame();
        return;
      }
    }

    // 2. Dialogue box: a click finishes the typewriter instantly — but
    // only while a line is still typing. Once the line is fully shown, the
    // click falls through to the hotspots behind the box: the box
    // (y 560-640) overlaps the cat (y 600-640) and Marlow's feet, and the
    // cat must stay clickable. Clicking the box never completes a line
    // that is already complete, so nothing is lost.
    if (D && typeof D.boxRect === 'function' && typeof D.isTyping === 'function') {
      var box = D.boxRect();
      if (inRect(p.x, p.y, { x0: box.x, y0: box.y, x1: box.x + box.w, y1: box.y + box.h }) && D.isTyping()) {
        D.complete();
        return;
      }
    }

    // 3. Inventory slots: select / deselect.
    if (window.Inventory && typeof window.Inventory.slotAt === 'function') {
      var slot = window.Inventory.slotAt(p.x, p.y);
      if (slot) {
        g.selected = (g.selected === slot.id) ? null : slot.id;
        if (window.__sfx) window.__sfx('click');
        return;
      }
    }

    // 4. The spectacles glint (only while the spectacles are still there).
    if (!g.flags.spectaclesTaken && inRect(p.x, p.y, GLINT)) {
      if (P) P.takeSpectacles();
      return;
    }

    // 5. Hotspots.
    var id = hotspotAt(p.x, p.y);
    if (!id || !P) return;
    if (g.selected) {
      var used = P.useItemOnHotspot(g.selected, id);
      // A successful use consumes the selection; a refusal keeps the item
      // selected so the player can try the next hotspot right away.
      if (used) g.selected = null;
    } else {
      P.clickHotspot(id);
    }
  }

  function onKey(e) {
    if (e.key === 'Escape' || e.key === 'Esc') {
      window.GameState.selected = null;
    }
  }

  function init(c) {
    canvas = c;
    canvas.addEventListener('mousemove', onMove);
    canvas.addEventListener('mouseleave', function () {
      window.GameState.hovered = null;
      window.GameState.mouse.x = -1;
      window.GameState.mouse.y = -1;
      canvas.style.cursor = 'default';
      canvas.title = '';
    });
    canvas.addEventListener('click', onClick);
    window.addEventListener('keydown', onKey);
  }

  window.Input = { init: init };
})();
