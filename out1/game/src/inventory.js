// inventory.js — Moth & Lantern: the POCKET bar + 4 slots.
//
// Strip: full width, y 648-712 (64 px), dark navy #0d1a22 with a 2 px brass
// top border. Label "POCKET" at x 16, y 672. Slots: 4 x 56x56 px at
// x 110, 180, 250, 320 (y 652-708), brass outline; an empty slot shows a
// faint dotted outline. Items (drawn as small canvas icons):
//   spectacles — round brass frames, two circles + bridge (40x24)
//   wick       — coiled white cord, a small spiral (36x36)
//   oilcan     — small brass can with spout (40x36)
//   matchbox   — red box, white label "SAFETY MATCHES" (40x28)
// Items are removed from the strip when used. Clicking a slot selects /
// deselects; the selected slot gets a bright brass fill + glow.

(function () {
  'use strict';

  var BAR = { x: 0, y: 648, w: 1280, h: 64 };
  var SLOT_X = [110, 180, 250, 320];
  var SLOT_Y = 652;
  var SLOT = 56;

  var ITEMS = {
    spectacles: { name: 'Spectacles', w: 40, h: 24 },
    wick: { name: 'Spare Wick', w: 36, h: 36 },
    oilcan: { name: 'Oil Can', w: 40, h: 36 },
    matchbox: { name: 'Matchbox', w: 40, h: 28 },
  };

  function inv() {
    return window.GameState ? window.GameState.inventory : [];
  }

  function addItem(id) {
    var list = inv();
    if (ITEMS[id] && list.indexOf(id) === -1) list.push(id);
  }

  function removeItem(id) {
    var list = inv();
    var i = list.indexOf(id);
    if (i !== -1) list.splice(i, 1);
    if (window.GameState && window.GameState.selected === id) {
      window.GameState.selected = null;
    }
  }

  function selectedItem() {
    var g = window.GameState;
    return g ? g.selected : null;
  }

  function hasItem(id) {
    return inv().indexOf(id) !== -1;
  }

  // Which slot (if any) is at canvas point (x, y)? Returns { id, name } or null.
  function slotAt(x, y) {
    var list = inv();
    for (var i = 0; i < SLOT_X.length; i++) {
      if (x >= SLOT_X[i] && x <= SLOT_X[i] + SLOT && y >= SLOT_Y && y <= SLOT_Y + SLOT) {
        if (i < list.length) return { id: list[i], name: ITEMS[list[i]].name, slot: i };
        return null;
      }
    }
    return null;
  }

  function drawIcon(ctx, id, cx, cy) {
    var it = ITEMS[id];
    if (!it) return;
    ctx.save();
    ctx.translate(cx, cy);
    if (id === 'spectacles') {
      // Two round brass frames + bridge, 40x24.
      ctx.strokeStyle = '#c9a227';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(-11, 0, 9, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(11, 0, 9, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-2, 0); ctx.lineTo(2, 0); ctx.stroke();
      ctx.strokeStyle = '#8a6d1f';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-20, -2); ctx.lineTo(-26, -6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(20, -2); ctx.lineTo(26, -6); ctx.stroke();
      // Glass glint.
      ctx.strokeStyle = 'rgba(242,232,213,0.9)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-15, -4); ctx.lineTo(-8, 3); ctx.stroke();
    } else if (id === 'wick') {
      // Coiled white cord: a small spiral, 36x36.
      ctx.strokeStyle = '#f2e8d5';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (var a = 0; a <= Math.PI * 5; a += 0.25) {
        var r = 2 + (a / (Math.PI * 5)) * 14;
        var px = Math.cos(a) * r;
        var py = Math.sin(a) * r;
        if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(18, -8); ctx.stroke();
    } else if (id === 'oilcan') {
      // Small brass can with spout, 40x36.
      ctx.fillStyle = '#8a6d1f';
      ctx.fillRect(-14, -8, 24, 26);
      ctx.fillStyle = '#c9a227';
      ctx.fillRect(-14, -8, 24, 5);
      ctx.beginPath();
      ctx.moveTo(10, -4); ctx.lineTo(19, -14); ctx.lineTo(19, -6); ctx.lineTo(10, 2);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5c4712';
      ctx.fillRect(-16, 2, 4, 16);
      ctx.fillStyle = '#c9a227';
      ctx.beginPath(); ctx.arc(-2, -11, 4, 0, Math.PI * 2); ctx.fill();
    } else if (id === 'matchbox') {
      // Red box, white label, 40x28.
      ctx.fillStyle = '#a63d2f';
      ctx.fillRect(-20, -14, 40, 28);
      ctx.fillStyle = '#f2e8d5';
      ctx.fillRect(-16, -9, 32, 18);
      ctx.fillStyle = '#a63d2f';
      ctx.font = 'bold 6px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('SAFETY', 0, -3);
      ctx.fillText('MATCHES', 0, 5);
    }
    ctx.restore();
  }

  function draw(ctx) {
    var g = window.GameState;
    var list = inv();

    ctx.save();
    // Bar.
    ctx.fillStyle = '#0d1a22';
    ctx.fillRect(BAR.x, BAR.y, BAR.w, BAR.h);
    ctx.fillStyle = '#c9a227';
    ctx.fillRect(BAR.x, BAR.y, BAR.w, 2);

    // "POCKET" label, small caps brass.
    ctx.fillStyle = '#c9a227';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('POCKET', 16, 680);

    // Slots.
    for (var i = 0; i < SLOT_X.length; i++) {
      var x = SLOT_X[i];
      var id = list[i];
      var isSelected = !!(g && id && g.selected === id);
      if (isSelected) {
        ctx.fillStyle = 'rgba(201,162,39,0.25)';
        ctx.fillRect(x, SLOT_Y, SLOT, SLOT);
      }
      ctx.strokeStyle = isSelected ? '#ffb347' : '#c9a227';
      ctx.lineWidth = isSelected ? 3 : 2;
      if (id) {
        ctx.strokeRect(x, SLOT_Y, SLOT, SLOT);
        drawIcon(ctx, id, x + SLOT / 2, SLOT_Y + SLOT / 2);
      } else {
        // Empty slot: faint dotted outline.
        ctx.save();
        ctx.setLineDash([3, 4]);
        ctx.globalAlpha = 0.45;
        ctx.strokeRect(x, SLOT_Y, SLOT, SLOT);
        ctx.restore();
      }
    }

    // Selected-item hint, right of the slots.
    if (g && g.selected && ITEMS[g.selected]) {
      ctx.fillStyle = '#f2e8d5';
      ctx.font = '16px Georgia, serif';
      ctx.fillText(ITEMS[g.selected].name + ' — click a hotspot to use it, Esc to put it away.',
        400, 680);
    }
    ctx.restore();
  }

  window.Inventory = {
    addItem: addItem,
    removeItem: removeItem,
    selectedItem: selectedItem,
    hasItem: hasItem,
    slotAt: slotAt,
    draw: draw,
  };
})();
