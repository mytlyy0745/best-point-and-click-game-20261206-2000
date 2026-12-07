// shots.js — Moth & Lantern: ?shot= staging presets.
//
// The ONLY file that reads the query param. applyShot() sets GameState,
// inventory, lamp state, Marlow's portrait (via state) and dialogue text
// deterministically for the four screenshot stagings in DESIGN §h. No
// randomness, no typing animation in progress — dialogue is fully rendered
// (say with { instant: true }). In shot mode main.js freezes GameState.time
// at 1000 ms so the same shot + seed always renders the same frame.
//
//   ?shot=cover   — state 'wick', Oil Can + Spare Wick in slots 1-2, lamp
//                    not yet oiled; lamp force-hovered, shelf + window
//                    labelled too; Marlow's "Oil her first, then the wick…"
//   ?shot=opening — state 'intro', nothing collected, Marlow's intro line.
//   ?shot=wick    — state 'wick', slot 1: Spare Wick, Marlow wearing his
//                    spectacles, "My spectacles! Put them in my hand, lad. …"
//   ?shot=lit     — state 'lit', lamp blazing, win banner up, Marlow's
//                    "There she is…" line, inventory empty.

(function () {
  'use strict';

  function sayInstant(speaker, text) {
    if (window.Dialogue && typeof window.Dialogue.say === 'function') {
      window.Dialogue.say(speaker, text, { instant: true });
    }
  }

  function resetForShot(g) {
    g.inventory = [];
    g.selected = null;
    g.won = false;
    g.flags.marlowClicks = 0;
    g.flags.spectaclesTaken = false;
    g.flags.oilcanTaken = false;
    g.flags.matchboxTaken = false;
    g.flags.lampOiled = false;
    g.flags.wickFitted = false;
    g.flags.earFlickUntil = 0;
    g.flags.flareUntil = 0;
    g.flags.stagingLabels = null;
    g.flags.forceHover = null;
    g.time = 1000; // frozen frame time (main.js holds it there in shot mode)
  }

  var PRESETS = {
    cover: function (g) {
      g.state = 'wick';
      g.flags.spectaclesTaken = true;
      g.flags.oilcanTaken = true;
      // Slots 1-2 exactly as DESIGN §f requires: Oil Can, then Spare Wick.
      g.inventory = ['oilcan', 'wick'];
      // Hero framing: lamp hovered (glow + label), shelf + window labelled.
      g.flags.forceHover = 'lamp';
      g.flags.stagingLabels = ['lamp', 'shelf', 'window'];
      var line = (window.Puzzles && window.Puzzles.MARLOW_LINES)
        ? window.Puzzles.MARLOW_LINES.wick
        : "Oil her first, then the wick. A dry wick in a dry lamp won't catch — she'll just smoke and sulk.";
      sayInstant('MARLOW', line);
    },

    opening: function (g) {
      g.state = 'intro';
      var line = (window.Puzzles && window.Puzzles.MARLOW_LINES)
        ? window.Puzzles.MARLOW_LINES.introFirst
        : "Lamp's dead, lad. Forty years she's never gone dark on my watch — " +
          "and tonight of all nights, I've lost my spectacles. I can't see my own hands.";
      sayInstant('MARLOW', line);
    },

    wick: function (g) {
      // State 'spectacles' just completed: Marlow has his spectacles on
      // (state 'wick' drives the 'glasses' portrait) and hands over the wick.
      g.state = 'wick';
      g.flags.spectaclesTaken = true;
      g.inventory = ['wick']; // slot 1: Spare Wick
      var line = (window.Puzzles && window.Puzzles.MARLOW_LINES)
        ? window.Puzzles.MARLOW_LINES.spectacles
        : "My spectacles! Put them in my hand, lad. … Ah. There you are, world. " +
          "Now — the spare wick's in my coat pocket. It's yours.";
      sayInstant('MARLOW', line);
    },

    lit: function (g) {
      g.state = 'lit';
      g.won = true;
      g.flags.spectaclesTaken = true;
      g.flags.oilcanTaken = true;
      g.flags.matchboxTaken = true;
      g.flags.lampOiled = true;
      g.flags.wickFitted = true;
      g.inventory = []; // every item used — the "after" shot
      var line = (window.Puzzles && window.Puzzles.MARLOW_LINES)
        ? window.Puzzles.MARLOW_LINES.lit
        : "There she is. Forty years, and she still knows the way home. " +
          "The Meridian's turning, lad. You did that.";
      sayInstant('MARLOW', line);
    },
  };

  // Reads ?shot= and ?seed= from the URL. Unknown or absent shot: normal
  // play (no preset applied). Called once by main.js at boot.
  function applyShot() {
    var g = window.GameState;
    if (!g) return;
    var params = new URLSearchParams(window.location.search || '');
    var shot = params.get('shot');
    var seed = params.get('seed');
    if (seed !== null && seed !== '') {
      var n = parseInt(seed, 10);
      if (!isNaN(n)) g.seed = n;
    }
    if (!shot || !PRESETS[shot]) return;
    g.shot = shot;
    resetForShot(g);
    PRESETS[shot](g);
  }

  window.Shots = { applyShot: applyShot, PRESETS: PRESETS };
})();
