/* Moth & Lantern — hotspots.js
 *
 * The six clickable hotspots (DESIGN §f), hit-testing, hover glow +
 * floating cursor labels, and the per-state label logic
 * ("Oil the lamp" vs "Look at the lamp", ...).
 *
 * Exports (global `hotspots`):
 *   hotspots.getHotspotAt(x, y)               — hotspot object or null
 *   hotspots.getLabel(hotspot, state, selectedItem) — cursor label text
 *   hotspots.drawHotspotHighlights(ctx, hovered)   — glow + label(s)
 *
 * `hovered` may be a hotspot id string, a hotspot object, or an array of
 * either (the cover shot force-hovers the lamp and pins labels on the
 * shelf and window too). Labels read window.GameState when state /
 * selectedItem are not passed, so shots.js presets just work.
 * Plain 2D canvas, no images. Palette is exact per DESIGN §b.
 */
var hotspots = (function () {
  'use strict';

  var AMBER = '#ffb347';
  var BRASS = '#c9a227';
  var NAVY = '#101c26';
  var CREAM = '#f2e8d5';

  /* The 6 rects from DESIGN §f — all >= 90 px wide. */
  var HOTSPOTS = [
    { id: 'lamp',   name: 'The Lamp',    x: 740,  y: 170, w: 220, h: 260 },
    { id: 'marlow', name: 'Marlow',      x: 250,  y: 330, w: 110, h: 320 },
    { id: 'window', name: 'Window Sill', x: 60,   y: 110, w: 180, h: 270 },
    { id: 'shelf',  name: 'Tool Shelf',  x: 1060, y: 150, w: 180, h: 190 },
    { id: 'desk',   name: 'Desk',        x: 1040, y: 470, w: 190, h: 150 },
    { id: 'cat',    name: 'The Cat',     x: 560,  y: 600, w: 80,  h: 40 }
  ];

  function flags() {
    return (window.GameState && window.GameState.flags) || {};
  }

  function currentState() {
    return (window.GameState && window.GameState.state) || 'intro';
  }

  function selectedItem() {
    if (window.GameState && window.GameState.selectedItem) {
      return window.GameState.selectedItem;
    }
    if (window.GameState && window.GameState.inventory) {
      var inv = window.GameState.inventory;
      for (var i = 0; i < inv.length; i++) {
        if (inv[i] && inv[i].selected) return inv[i].id || inv[i];
      }
    }
    return null;
  }

  function getHotspotById(id) {
    for (var i = 0; i < HOTSPOTS.length; i++) {
      if (HOTSPOTS[i].id === id) return HOTSPOTS[i];
    }
    return null;
  }

  function getHotspotAt(x, y) {
    /* Later entries are checked first so small overlaps (cat on rug)
       resolve to the smaller hotspot. Order in the table is already
       big-to-small for the overlaps that exist. */
    for (var i = HOTSPOTS.length - 1; i >= 0; i--) {
      var h = HOTSPOTS[i];
      if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) {
        return h;
      }
    }
    return null;
  }

  /* Cursor label logic — follows the current valid action (DESIGN §f).
   * The lamp label is driven by the selected inventory item first,
   * then by game state; window/shelf/desk labels flip from "Take ..."
   * to "Look ..." once their item is gone. */
  function getLabel(hotspot, state, selItem) {
    var h = (typeof hotspot === 'string') ? getHotspotById(hotspot) : hotspot;
    if (!h) return '';
    state = state || currentState();
    selItem = (typeof selItem === 'undefined') ? selectedItem() : selItem;
    var f = flags();
    switch (h.id) {
      case 'lamp':
        if (selItem === 'oilcan') return 'Oil the lamp';
        if (selItem === 'wick') return 'Fit the wick';
        if (selItem === 'matchbox') return 'Light the lamp';
        if (state === 'lit') return 'The Lamp (lit)';
        if (state === 'oil') return 'The Lamp (oiled)';
        return 'Look at the lamp';
      case 'marlow':
        return 'Talk to Marlow';
      case 'window':
        return f.spectaclesTaken ? 'Look out the window' : 'Take the spectacles';
      case 'shelf':
        return f.oilCanTaken ? 'Look at the shelf' : 'Take the oil can';
      case 'desk':
        return f.matchboxTaken ? 'Look at the desk' : 'Take the matchbox';
      case 'cat':
        return 'Pet the cat';
      default:
        return h.name;
    }
  }

  function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  /* Floating label pill above a hotspot rect. */
  function drawFloatingLabel(ctx, h, label) {
    label = label || getLabel(h);
    ctx.save();
    ctx.font = '600 15px sans-serif';
    var tw = ctx.measureText(label).width;
    var pad = 10;
    var bw = tw + pad * 2;
    var bx = h.x + h.w / 2 - bw / 2;
    var by = h.y - 34;
    if (bx < 8) bx = 8;
    if (bx + bw > 1272) bx = 1272 - bw;
    if (by < 8) by = h.y + h.h + 10;
    ctx.fillStyle = 'rgba(16,28,38,0.92)';
    roundRect(ctx, bx, by, bw, 26, 13);
    ctx.fill();
    ctx.strokeStyle = BRASS;
    ctx.lineWidth = 1.5;
    roundRect(ctx, bx, by, bw, 26, 13);
    ctx.stroke();
    ctx.fillStyle = CREAM;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, bx + bw / 2, by + 14);
    ctx.restore();
  }

  /* Amber hover glow around a hotspot rect + its floating label. */
  function drawHotspotGlow(ctx, h) {
    ctx.save();
    ctx.shadowColor = AMBER;
    ctx.shadowBlur = 18;
    ctx.strokeStyle = 'rgba(255,179,71,0.9)';
    ctx.lineWidth = 3;
    roundRect(ctx, h.x - 4, h.y - 4, h.w + 8, h.h + 8, 10);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,179,71,0.08)';
    roundRect(ctx, h.x - 4, h.y - 4, h.w + 8, h.h + 8, 10);
    ctx.fill();
    ctx.restore();
  }

  function normalizeHovered(hovered) {
    if (!hovered) return [];
    var list = Array.isArray(hovered) ? hovered : [hovered];
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var h = (typeof list[i] === 'string') ? getHotspotById(list[i]) : list[i];
      if (h) out.push(h);
    }
    return out;
  }

  function drawHotspotHighlights(ctx, hovered) {
    var list = normalizeHovered(hovered);
    for (var i = 0; i < list.length; i++) {
      drawHotspotGlow(ctx, list[i]);
      drawFloatingLabel(ctx, list[i]);
    }
  }

  return {
    HOTSPOTS: HOTSPOTS,
    getHotspotById: getHotspotById,
    getHotspotAt: getHotspotAt,
    getLabel: getLabel,
    labelFor: getLabel,
    drawFloatingLabel: drawFloatingLabel,
    drawHotspotHighlights: drawHotspotHighlights,
    /* Alias for the main loop's generic draw call. */
    draw: drawHotspotHighlights
  };
})();

/* Coordinator integration: main.js calls window.Hotspots (capitalised). */
window.Hotspots = hotspots;
