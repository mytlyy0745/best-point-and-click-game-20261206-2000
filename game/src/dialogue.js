// dialogue.js — Moth & Lantern: dialogue box, typewriter, win banner.
//
// Box: x 40-1240, y 560-640, deep navy #101c26 at 92% opacity, 2 px brass
// border #c9a227, speaker name in brass small caps, cream #f2e8d5 text at
// 20 px, 2 lines max. Typewriter: 25 ms per character; a click on the box
// completes the line instantly. Marlow's portrait (character.drawPortrait)
// sits at the left of the box; its expression follows the game state.
// Win banner (state 'lit'): "THE LIGHT IS LIT" + sub-line + Play again.

(function () {
  'use strict';

  var BOX = { x: 40, y: 560, w: 1200, h: 80 };
  var PLAY_AGAIN = { x: 560, y: 420, w: 160, h: 50 };
  var TYPE_MS = 25; // per character (DESIGN §g)

  // Portrait expression per game state (DESIGN §e). character.js implements
  // drawPortrait(ctx, expression) for these five strings.
  var PORTRAIT = {
    intro: 'squinting',
    spectacles: 'squinting',
    wick: 'spectacles',
    oil: 'nodding',
    lit: 'beaming',
  };

  var current = { speaker: '', text: '', shown: 0, startedAt: 0, instant: false };
  var hasLine = false;

  function say(speaker, text, opts) {
    current = {
      speaker: speaker,
      text: text,
      shown: 0,
      startedAt: window.GameState ? window.GameState.time : 0,
      instant: !!(opts && opts.instant),
    };
    hasLine = true;
  }

  // Live character count from the clock, not from the last draw: isTyping()
  // must answer correctly even between frames.
  function shownCount() {
    if (current.instant) return current.text.length;
    var elapsed = (window.GameState ? window.GameState.time : 0) - current.startedAt;
    var n = Math.floor(elapsed / TYPE_MS);
    if (n > current.text.length) n = current.text.length;
    if (n < 0) n = 0;
    return n;
  }

  function isTyping() {
    return hasLine && !current.instant && shownCount() < current.text.length;
  }

  // Finish the line at once (click on the dialogue box). shownCount()
  // recomputes from the clock, so setting shown alone is a no-op (QA B2):
  // mark the line instant so the full text shows.
  function complete() {
    current.shown = current.text.length;
    current.instant = true;
  }

  function visibleText() {
    current.shown = shownCount();
    return current.text.slice(0, current.shown);
  }

  function wrapLines(ctx, text, maxWidth) {
    var words = text.split(' ');
    var lines = [''];
    var li = 0;
    for (var i = 0; i < words.length; i++) {
      var test = lines[li] === '' ? words[i] : lines[li] + ' ' + words[i];
      if (ctx.measureText(test).width > maxWidth && lines[li] !== '') {
        lines.push(words[i]);
        li++;
      } else {
        lines[li] = test;
      }
    }
    return lines.slice(0, 2); // 2 lines max per the design
  }

  function drawBox(ctx) {
    if (!hasLine) return;
    var g = window.GameState;

    ctx.save();
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = '#101c26';
    ctx.fillRect(BOX.x, BOX.y, BOX.w, BOX.h);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#c9a227';
    ctx.lineWidth = 2;
    ctx.strokeRect(BOX.x, BOX.y, BOX.w, BOX.h);

    // Marlow's portrait at the left of the box (speaker MARLOW only; the
    // portrait frame stays for YOU/CAT lines so the box never jumps).
    var px = BOX.x + 14;
    var py = BOX.y + 8;
    ctx.fillStyle = '#0d2027';
    ctx.fillRect(px, py, 64, 64);
    ctx.strokeStyle = '#c9a227';
    ctx.lineWidth = 1;
    ctx.strokeRect(px, py, 64, 64);
    if (window.Character && typeof window.Character.drawPortrait === 'function') {
      var expr = current.speaker === 'MARLOW'
        ? (PORTRAIT[g.state] || 'squinting')
        : (current.speaker === 'CAT' ? 'cat' : 'you');
      /* drawPortrait takes a centre + radius: centre the 60px disc in the
         64x64 frame (px,py is the frame's top-left corner). */
      window.Character.drawPortrait(ctx, expr, px + 32, py + 32, 30);
    }

    // Speaker tag, brass small caps.
    ctx.fillStyle = '#c9a227';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(current.speaker, BOX.x + 96, BOX.y + 10);

    // Body text, cream 20 px, up to 2 lines.
    ctx.fillStyle = '#f2e8d5';
    ctx.font = '20px Georgia, serif';
    var lines = wrapLines(ctx, visibleText(), BOX.w - 116);
    for (var i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], BOX.x + 96, BOX.y + 32 + i * 24);
    }

    // Typing hint: a small blinking caret while the line is still typing.
    if (isTyping() && Math.floor((g.time || 0) / 400) % 2 === 0) {
      ctx.fillStyle = '#c9a227';
      var last = lines[lines.length - 1] || '';
      ctx.fillRect(BOX.x + 96 + ctx.measureText(last).width + 4,
        BOX.y + 32 + (lines.length - 1) * 24, 2, 20);
    }
    ctx.restore();
  }

  function drawWinBanner(ctx) {
    // Exact strings from DESIGN §g.
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Soft dark plate behind the banner so it reads over the glow.
    ctx.fillStyle = 'rgba(13,32,39,0.72)';
    ctx.fillRect(340, 240, 600, 260);

    ctx.fillStyle = '#c9a227';
    ctx.font = 'bold 56px Georgia, serif';
    ctx.fillText('THE LIGHT IS LIT', 640, 300);

    ctx.fillStyle = '#f2e8d5';
    ctx.font = '22px Georgia, serif';
    ctx.fillText('The Meridian turns for home. You did that, lad.', 640, 350);

    // "Play again" button (x 560-720, y 420-470).
    var hovered = window.GameState.hovered === null &&
      window.GameState.mouse.x >= PLAY_AGAIN.x &&
      window.GameState.mouse.x <= PLAY_AGAIN.x + PLAY_AGAIN.w &&
      window.GameState.mouse.y >= PLAY_AGAIN.y &&
      window.GameState.mouse.y <= PLAY_AGAIN.y + PLAY_AGAIN.h;
    ctx.fillStyle = hovered ? '#8a6d1f' : '#5c4712';
    ctx.fillRect(PLAY_AGAIN.x, PLAY_AGAIN.y, PLAY_AGAIN.w, PLAY_AGAIN.h);
    ctx.strokeStyle = '#c9a227';
    ctx.lineWidth = 2;
    ctx.strokeRect(PLAY_AGAIN.x, PLAY_AGAIN.y, PLAY_AGAIN.w, PLAY_AGAIN.h);
    ctx.fillStyle = '#f2e8d5';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillText('Play again', 640, 446);
    ctx.restore();
  }

  function draw(ctx) {
    drawBox(ctx);
    if (window.GameState && window.GameState.state === 'lit') drawWinBanner(ctx);
  }

  window.Dialogue = {
    say: say,
    complete: complete,
    isTyping: isTyping,
    draw: draw,
    boxRect: function () { return { x: BOX.x, y: BOX.y, w: BOX.w, h: BOX.h }; },
    playAgainRect: function () {
      return { x: PLAY_AGAIN.x, y: PLAY_AGAIN.y, w: PLAY_AGAIN.w, h: PLAY_AGAIN.h };
    },
  };
})();
