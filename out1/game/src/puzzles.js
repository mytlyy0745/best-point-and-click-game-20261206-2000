// puzzles.js — Moth & Lantern: the puzzle state machine.
//
// The ONLY file that changes GameState.state:
//   intro -> spectacles -> wick -> oil -> lit
// One function per transition, plus the use-item-on-hotspot resolver and
// every refusal line. A refusal always names the next story-logic step —
// there are no silent fails and no "that doesn't work" dead ends.
//
// Dialogue strings are exact from DESIGN §e/§g; do not paraphrase them.

(function () {
  'use strict';

  function G() { return window.GameState; }
  function say(speaker, text) {
    if (window.Dialogue && typeof window.Dialogue.say === 'function') {
      window.Dialogue.say(speaker, text);
    }
  }
  function sfx(name) { if (window.__sfx) window.__sfx(name); }

  // Marlow's state-keyed lines (DESIGN §e, exact strings).
  var MARLOW_LINES = {
    introFirst:
      "Lamp's dead, lad. Forty years she's never gone dark on my watch — " +
      "and tonight of all nights, I've lost my spectacles. I can't see my own hands.",
    introSecond:
      "Check the window sill. I was watching the Meridian come in, and — ah. " +
      "That's where I left them, I think.",
    spectacles:
      "My spectacles! Put them in my hand, lad. … Ah. There you are, world. " +
      "Now — the spare wick's in my coat pocket. It's yours.",
    wick:
      "Oil her first, then the wick. A dry wick in a dry lamp won't catch — " +
      "she'll just smoke and sulk.",
    oil:
      "She's oiled. Now the wick, then the matchbox on the desk. " +
      "Strike it bold, lad — don't be shy with her.",
    lit:
      "There she is. Forty years, and she still knows the way home. " +
      "The Meridian's turning, lad. You did that.",
    // Clicking the lamp before step 1: Marlow recaps the whole chain.
    lampBeforeStep1:
      "Cold as a well, isn't she? Oil first — but you'll need the wick, and " +
      "the wick's in my coat, and my coat's no good to me without my eyes.",
  };

  // ---- Transitions (one function each) ----

  // Step 1: take the spectacles off the window sill.
  function takeSpectacles() {
    var g = G();
    if (g.flags.spectaclesTaken) return false;
    g.flags.spectaclesTaken = true;
    if (window.Inventory) window.Inventory.addItem('spectacles');
    sfx('clink');
    say('YOU', 'Found them — his spectacles, right where he said. ' +
      'The brass is still warm from his pocket.');
    g.state = 'spectacles';
    return true;
  }

  // Step 2: give the spectacles to Marlow; he hands over the spare wick.
  function giveSpectacles() {
    var g = G();
    if (g.state !== 'spectacles') return false;
    if (window.Inventory) window.Inventory.removeItem('spectacles');
    if (window.Inventory) window.Inventory.addItem('wick');
    g.state = 'wick';
    sfx('clink');
    say('MARLOW', MARLOW_LINES.spectacles);
    return true;
  }

  // Step 3a: take the brass oil can off the tool shelf.
  function takeOilCan() {
    var g = G();
    if (g.flags.oilcanTaken) return false;
    g.flags.oilcanTaken = true;
    if (window.Inventory) window.Inventory.addItem('oilcan');
    sfx('click');
    say('YOU', 'The oil can. Heavy, full, and smelling of paraffin and forty years of nights.');
    return true;
  }

  // Step 3b: pour oil into the lamp. Only valid once the wick is in hand.
  function pourOil() {
    var g = G();
    if (g.state !== 'wick') return false;
    if (window.Inventory) window.Inventory.removeItem('oilcan');
    g.flags.lampOiled = true;
    g.state = 'oil';
    sfx('glug');
    say('YOU', 'You pour the oil in slow, the way Marlow taught you — ' +
      'steady, no spills, no hurry.');
    return true;
  }

  // Step 4a: fit the spare wick into the oiled lamp burner.
  function fitWick() {
    var g = G();
    if (g.state !== 'oil' || !g.flags.lampOiled) return false;
    if (window.Inventory) window.Inventory.removeItem('wick');
    g.flags.wickFitted = true;
    sfx('click');
    say('YOU', 'The wick slides in clean. It drinks the oil at once, darkening to amber.');
    return true;
  }

  // Step 4b: take the matchbox off the desk.
  function takeMatchbox() {
    var g = G();
    if (g.flags.matchboxTaken) return false;
    g.flags.matchboxTaken = true;
    if (window.Inventory) window.Inventory.addItem('matchbox');
    sfx('click');
    say('YOU', 'The matchbox. Three matches left, and the striker worn smooth.');
    return true;
  }

  // Step 4c: strike the match on the oiled, wicked lamp — the lamp lights.
  function lightLamp() {
    var g = G();
    if (g.state !== 'oil' || !g.flags.wickFitted) return false;
    if (window.Inventory) window.Inventory.removeItem('matchbox');
    g.flags.flareUntil = g.time + 400; // 400 ms strike flare (main.js draws it)
    g.state = 'lit';
    g.won = true;
    sfx('strike');
    say('YOU', 'You strike the match — once, twice — and the wick takes with a soft *whump*.');
    // The win chord lands with the light, a beat after the strike.
    setTimeout(function () { sfx('chord'); }, 450);
    return true;
  }

  // ---- Refusals: every wrong combination answers in story logic ----

  function refuseLampWithWickDry() {
    say('MARLOW', "Dry wick in a dry lamp won't catch, lad.");
  }

  // ---- The resolver: an inventory item used on a hotspot ----

  function useItemOnHotspot(item, hotspot) {
    var g = G();
    if (!item || !hotspot) return false;
    sfx('click');

    if (hotspot === 'lamp') {
      if (item === 'oilcan') {
        if (g.state === 'wick') return pourOil();
        if (g.state === 'oil' || g.state === 'lit') {
          say('YOU', "She's already oiled. No sense pouring good paraffin on a lit lamp.");
          return false;
        }
        say('MARLOW', "Steady, lad. I can't see a thing yet — find my spectacles first, " +
          "and the wick's yours after.");
        return false;
      }
      if (item === 'wick') {
        if (g.state === 'oil') return fitWick();
        if (g.state === 'wick') { refuseLampWithWickDry(); return false; }
        if (g.state === 'lit') {
          say('YOU', 'The lamp is already burning. The wick did its work.');
          return false;
        }
        say('MARLOW', "Not yet, lad. The wick's no good to anyone until I can see — " +
          "spectacles first.");
        return false;
      }
      if (item === 'matchbox') {
        if (g.state === 'oil' && g.flags.wickFitted) return lightLamp();
        if (g.state === 'oil' && !g.flags.wickFitted) {
          say('MARLOW', "The wick's not in yet. Fit the wick first, then strike the match.");
          return false;
        }
        if (g.state === 'wick') {
          say('MARLOW', "The lamp's not oiled yet. Oil first, then the wick, then the match.");
          return false;
        }
        say('MARLOW', "Hold your matches, lad. Spectacles first, then the wick, then the oil.");
        return false;
      }
      if (item === 'spectacles') {
        say('YOU', 'The spectacles are for Marlow’s eyes, not the lamp. He’s the one who’s blind.');
        return false;
      }
    }

    if (hotspot === 'marlow') {
      if (item === 'spectacles') {
        if (g.state === 'spectacles') return giveSpectacles();
        say('MARLOW', "Ah — my spectacles. Thank you, lad.");
        return false;
      }
      if (item === 'wick') {
        say('MARLOW', "He already gave you the wick, lad. The lamp's waiting — oil her first.");
        return false;
      }
      if (item === 'oilcan') {
        say('MARLOW', "Not me, lad — the lamp. Pour it in her, slow and steady.");
        return false;
      }
      if (item === 'matchbox') {
        say('MARLOW', "Not me, lad — the lamp. Strike it bold, once the wick's in.");
        return false;
      }
    }

    if (hotspot === 'cat') {
      say('CAT', 'Mrrp.');
      g.flags.earFlickUntil = g.time + 600;
      sfx('mrrp');
      return true;
    }

    // Anything else: the item does not belong there; say where it does.
    var home = { spectacles: 'Marlow', wick: 'the lamp', oilcan: 'the lamp', matchbox: 'the lamp' }[item];
    say('YOU', 'That belongs ' + (home === 'Marlow' ? 'with Marlow' : 'on ' + home) + ', not here.');
    return false;
  }

  // ---- Clicking a hotspot with nothing selected ----

  function clickHotspot(id) {
    var g = G();
    if (!id) return false;
    sfx('click');

    if (id === 'marlow') {
      if (g.state === 'intro') {
        g.flags.marlowClicks++;
        say('MARLOW', g.flags.marlowClicks === 1 ? MARLOW_LINES.introFirst : MARLOW_LINES.introSecond);
      } else if (g.state === 'spectacles') {
        // DESIGN step 2, first option: clicking Marlow while holding the
        // spectacles trades them (the line IS the handover). The
        // select-spectacles-then-click-Marlow path resolves the same way
        // through useItemOnHotspot.
        if (g.inventory.indexOf('spectacles') !== -1) giveSpectacles();
        else say('MARLOW', MARLOW_LINES.spectacles);
      } else if (g.state === 'wick') {
        say('MARLOW', MARLOW_LINES.wick);
      } else if (g.state === 'oil') {
        say('MARLOW', MARLOW_LINES.oil);
      } else if (g.state === 'lit') {
        say('MARLOW', MARLOW_LINES.lit);
      }
      return true;
    }

    if (id === 'lamp') {
      if (g.state === 'intro') { say('MARLOW', MARLOW_LINES.lampBeforeStep1); return true; }
      if (g.state === 'spectacles') {
        say('MARLOW', "My spectacles, lad — put them in my hand and I'll find you that wick.");
        return true;
      }
      if (g.state === 'wick') {
        if (g.inventory.indexOf('oilcan') !== -1) {
          say('YOU', 'The lamp needs oil first. Select the oil can in your pocket, then click the lamp.');
        } else {
          say('MARLOW', MARLOW_LINES.wick);
        }
        return true;
      }
      if (g.state === 'oil') {
        if (!g.flags.wickFitted && g.inventory.indexOf('wick') !== -1) {
          say('YOU', "She's oiled and waiting. Select the spare wick in your pocket, then click the lamp.");
        } else if (g.flags.wickFitted && g.inventory.indexOf('matchbox') !== -1) {
          say('YOU', "The wick's in. Select the matchbox in your pocket, then click the lamp.");
        } else if (g.flags.wickFitted) {
          say('YOU', "The wick's in and drinking oil. The matchbox is on the desk.");
        } else {
          say('YOU', "She's oiled and waiting for her wick.");
        }
        return true;
      }
      if (g.state === 'lit') {
        say('YOU', 'The lamp burns bright. The Meridian is turning for home.');
        return true;
      }
    }

    if (id === 'window') {
      if (!g.flags.spectaclesTaken) {
        // The glint itself is a sub-rect handled by input.js; a sill click
        // anywhere else points the player at it.
        say('YOU', 'Something small and brass glints on the sill, catching what little light there is.');
      } else {
        say('YOU', "Rain on the glass, and past it the Meridian's running light, holding steady — for now.");
      }
      return true;
    }

    if (id === 'shelf') {
      if (!g.flags.oilcanTaken) return takeOilCan();
      say('YOU', 'Jars, rope, and a spare mantle. Nothing else you need up here.');
      return true;
    }

    if (id === 'desk') {
      if (!g.flags.matchboxTaken) return takeMatchbox();
      say('YOU', "The logbook's last entry: 'Lamp out. Apprentice on the case.' The mug's cold.");
      return true;
    }

    if (id === 'cat') {
      g.flags.earFlickUntil = g.time + 600;
      sfx('mrrp');
      say('CAT', 'Mrrp.');
      return true;
    }

    return false;
  }

  // ---- Reset (Play again) ----

  function resetGame() {
    var g = G();
    g.state = 'intro';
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
    if (window.Dialogue) window.Dialogue.say('MARLOW', MARLOW_LINES.introFirst);
  }

  window.Puzzles = {
    MARLOW_LINES: MARLOW_LINES,
    takeSpectacles: takeSpectacles,
    giveSpectacles: giveSpectacles,
    takeOilCan: takeOilCan,
    pourOil: pourOil,
    fitWick: fitWick,
    takeMatchbox: takeMatchbox,
    lightLamp: lightLamp,
    useItemOnHotspot: useItemOnHotspot,
    clickHotspot: clickHotspot,
    resetGame: resetGame,
  };
})();
