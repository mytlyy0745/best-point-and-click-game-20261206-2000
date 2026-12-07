/* Moth & Lantern — character.js
 *
 * Draws Marlow (the old lighthouse keeper) and the cat, plus Marlow's
 * dialogue-box portrait in four expressions.
 *
 * Exports (global `character`):
 *   character.drawMarlow(ctx, state)      — full sprite, x 250-360, y 330-650
 *   character.drawCat(ctx, earFlick)      — sleeping curled cat on the rug
 *   character.drawPortrait(ctx, expression, x, y, r) — dialogue portrait
 *
 * `state` may be a game-state string ('intro' | 'spectacles' | 'wick' |
 * 'oil' | 'lit') or an object { state, spectacles, headTurn, time }.
 * Spectacles appear from 'spectacles' onward. Breathing is a slow
 * 1.00 <-> 1.02 scale; it freezes when window.__SHOT_TIME__ is set.
 * Plain 2D canvas, no images. Palette is exact per DESIGN §b.
 */
var character = (function () {
  'use strict';

  var P = {
    rust: '#a63d2f', rustDark: '#7e2c21', rustLight: '#c05a48',
    skin: '#e8c39a', skinShadow: '#c99e72',
    beard: '#e8e4d8', cap: '#2c3a42', capDark: '#1d282e',
    brassHi: '#c9a227', brass: '#8a6d1f',
    stick: '#4a3220', stickHi: '#8a6844',
    cream: '#f2e8d5', navy: '#101c26',
    catGrey: '#8a8f96', catDark: '#6a6f76', catPink: '#c98a8a'
  };

  function nowSeconds() {
    if (typeof window.__SHOT_TIME__ === 'number') return window.__SHOT_TIME__;
    return performance.now() / 1000;
  }

  function optsFrom(state) {
    var o = { spectacles: false, headTurn: 0, time: nowSeconds() };
    if (!state) return o;
    if (typeof state === 'string') {
      o.state = state;
      /* Marlow wears the spectacles only AFTER the player hands them over
         (state wick/oil/lit). In state 'spectacles' the player holds them
         and Marlow is still squinting (QA B3). */
      o.spectacles = (state === 'wick' || state === 'oil' || state === 'lit');
    } else {
      o.state = state.state || 'intro';
      o.spectacles = !!state.spectacles ||
        (state.state === 'wick' || state.state === 'oil' || state.state === 'lit');
      if (typeof state.headTurn === 'number') o.headTurn = state.headTurn;
      if (typeof state.time === 'number') o.time = state.time;
    }
    return o;
  }

  function ellipse(g, cx, cy, rx, ry) {
    g.beginPath();
    g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  }

  /* ---------- Marlow ---------- */

  function drawMarlow(ctx, state) {
    var o = optsFrom(state);
    var t = o.time;
    /* Slow breathing: body scale 1.00 <-> 1.02 about the feet (305, 650). */
    var breathe = 1 + 0.012 * Math.sin(t * 1.2);
    var turn = o.headTurn; /* -1 (away) .. 1 (toward cursor) */
    var sway = Math.sin(t * 0.9) * 2; /* beard sway */

    ctx.save();
    ctx.translate(305, 650);
    ctx.scale(breathe, breathe);
    ctx.translate(-305, -650);

    /* Walking stick first (behind the hand): planted at x 370. */
    ctx.strokeStyle = P.stick;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(368, 472);
    ctx.lineTo(372, 650);
    ctx.stroke();
    ctx.strokeStyle = P.stickHi;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(367, 480);
    ctx.lineTo(370, 640);
    ctx.stroke();
    ctx.fillStyle = P.brass;
    ctx.beginPath();
    ctx.arc(368, 470, 7, 0, Math.PI * 2);
    ctx.fill();

    /* Coat: wide trapezoid, big round belly — the red-blob silhouette. */
    ctx.fillStyle = P.rust;
    ctx.beginPath();
    ctx.moveTo(272, 438);
    ctx.lineTo(338, 438);
    ctx.lineTo(356, 622);
    ctx.lineTo(254, 622);
    ctx.closePath();
    ctx.fill();
    /* Belly highlight + shaded far side. */
    ctx.fillStyle = P.rustLight;
    ellipse(ctx, 296, 540, 42, 62);
    ctx.fill();
    ctx.fillStyle = 'rgba(126,44,33,0.55)';
    ctx.beginPath();
    ctx.moveTo(338, 438);
    ctx.lineTo(356, 622);
    ctx.lineTo(330, 622);
    ctx.lineTo(322, 438);
    ctx.closePath();
    ctx.fill();
    /* Coat hem + collar. */
    ctx.fillStyle = P.rustDark;
    ctx.fillRect(254, 612, 102, 10);
    ctx.beginPath();
    ctx.moveTo(282, 438);
    ctx.lineTo(328, 438);
    ctx.lineTo(318, 462);
    ctx.lineTo(292, 462);
    ctx.closePath();
    ctx.fill();
    /* Brass buttons down the front. */
    ctx.fillStyle = P.brassHi;
    for (var b = 0; b < 3; b++) {
      ctx.beginPath();
      ctx.arc(305, 486 + b * 44, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    /* Boots peeking under the hem. */
    ctx.fillStyle = '#241a10';
    ellipse(ctx, 278, 632, 18, 9);
    ctx.fill();
    ellipse(ctx, 332, 632, 18, 9);
    ctx.fill();

    /* Right arm reaching to the stick. */
    ctx.strokeStyle = P.rust;
    ctx.lineWidth = 20;
    ctx.beginPath();
    ctx.moveTo(336, 458);
    ctx.lineTo(364, 478);
    ctx.stroke();
    ctx.fillStyle = P.skin;
    ctx.beginPath();
    ctx.arc(366, 480, 9, 0, Math.PI * 2);
    ctx.fill();

    /* Head: skin circle, flat cap, white beard blob. */
    var hx = 305 + turn * 6;
    ctx.fillStyle = P.skin;
    ctx.beginPath();
    ctx.arc(hx, 392, 34, 0, Math.PI * 2);
    ctx.fill();
    /* Nose. */
    ctx.fillStyle = P.skinShadow;
    ctx.beginPath();
    ctx.arc(hx + 10 + turn * 2, 396, 6, 0, Math.PI * 2);
    ctx.fill();
    /* White beard: big blob under the face, swaying. */
    ctx.fillStyle = P.beard;
    ctx.beginPath();
    ctx.ellipse(hx + sway, 428, 30, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(hx + sway - 14, 442, 12, 10, 0.3, 0, Math.PI * 2);
    ctx.ellipse(hx + sway + 14, 442, 12, 10, -0.3, 0, Math.PI * 2);
    ctx.fill();
    /* Moustache. */
    ctx.fillStyle = P.beard;
    ellipse(ctx, hx + 4 + turn, 408, 16, 6);
    ctx.fill();

    /* Eyes: squinting lines in intro, open dots once he can see. */
    ctx.strokeStyle = '#2c1c12';
    ctx.lineWidth = 2;
    var ex1 = hx - 12 + turn * 2, ex2 = hx + 12 + turn * 2, ey = 386;
    if (o.spectacles) {
      ctx.fillStyle = '#2c1c12';
      ctx.beginPath();
      ctx.arc(ex1, ey, 2.5, 0, Math.PI * 2);
      ctx.arc(ex2, ey, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(ex1 - 5, ey);
      ctx.lineTo(ex1 + 5, ey);
      ctx.moveTo(ex2 - 5, ey);
      ctx.lineTo(ex2 + 5, ey);
      ctx.stroke();
    }
    /* Bushy brows. */
    ctx.strokeStyle = P.beard;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(ex1 - 6, ey - 8);
    ctx.lineTo(ex1 + 6, ey - 9);
    ctx.moveTo(ex2 - 6, ey - 9);
    ctx.lineTo(ex2 + 6, ey - 8);
    ctx.stroke();

    /* Spectacles: two white circles + bridge + glint. */
    if (o.spectacles) {
      ctx.strokeStyle = P.cream;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ex1, ey, 11, 0, Math.PI * 2);
      ctx.arc(ex2, ey, 11, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(ex1 + 11, ey - 2);
      ctx.lineTo(ex2 - 11, ey - 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(ex2 - 4, ey - 8);
      ctx.lineTo(ex2 + 2, ey + 2);
      ctx.stroke();
    }

    /* Flat cap: dark crown + brim toward the lamp. */
    ctx.fillStyle = P.cap;
    ctx.beginPath();
    ctx.ellipse(hx, 364, 36, 14, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = P.capDark;
    ctx.beginPath();
    ctx.moveTo(hx + 8, 360);
    ctx.lineTo(hx + 46, 368);
    ctx.lineTo(hx + 8, 372);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(242,232,213,0.25)';
    ctx.fillRect(hx - 30, 356, 52, 3);

    ctx.restore();
  }

  /* ---------- the cat ---------- */

  function drawCat(ctx, earFlick) {
    /* Sleeping curled grey shape on the rug, x 560-640, y 600-640. */
    ctx.save();
    /* Curled body. */
    ctx.fillStyle = P.catGrey;
    ellipse(ctx, 598, 622, 38, 16);
    ctx.fill();
    /* Darker stripes on the back. */
    ctx.strokeStyle = P.catDark;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(578, 610);
    ctx.quadraticCurveTo(584, 620, 578, 630);
    ctx.moveTo(598, 607);
    ctx.quadraticCurveTo(604, 620, 598, 633);
    ctx.moveTo(616, 610);
    ctx.quadraticCurveTo(622, 620, 616, 630);
    ctx.stroke();
    /* Tail curled around the body. */
    ctx.strokeStyle = P.catDark;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(560, 626);
    ctx.quadraticCurveTo(548, 636, 566, 638);
    ctx.stroke();
    /* Head tucked against the body, facing right. */
    ctx.fillStyle = P.catGrey;
    ctx.beginPath();
    ctx.arc(630, 614, 13, 0, Math.PI * 2);
    ctx.fill();
    /* Ears: the left one flicks when earFlick is true. */
    ctx.fillStyle = P.catGrey;
    ctx.beginPath();
    ctx.moveTo(620, 606);
    ctx.lineTo(622, 594);
    ctx.lineTo(630, 603);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    if (earFlick) {
      /* Flicked ear: raised, with motion ticks. */
      ctx.moveTo(636, 604);
      ctx.lineTo(642, 590);
      ctx.lineTo(646, 602);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = P.catDark;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(650, 592);
      ctx.lineTo(654, 588);
      ctx.moveTo(652, 598);
      ctx.lineTo(657, 596);
      ctx.stroke();
    } else {
      ctx.moveTo(636, 604);
      ctx.lineTo(640, 593);
      ctx.lineTo(646, 602);
      ctx.closePath();
      ctx.fill();
    }
    /* Inner ear. */
    ctx.fillStyle = P.catPink;
    ctx.beginPath();
    ctx.moveTo(623, 602);
    ctx.lineTo(624, 596);
    ctx.lineTo(628, 601);
    ctx.closePath();
    ctx.fill();
    /* Closed eye + nose. */
    ctx.strokeStyle = P.catDark;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(632, 612, 3, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.fillStyle = P.catPink;
    ctx.beginPath();
    ctx.arc(642, 616, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /* ---------- dialogue portrait ---------- */

  function drawPortrait(ctx, expression, x, y, r) {
    /* Default home: left end of the dialogue box (x 40-1240, y 560-640). */
    x = (typeof x === 'number') ? x : 110;
    y = (typeof y === 'number') ? y : 600;
    r = (typeof r === 'number') ? r : 34;
    expression = expression || 'squinting';

    ctx.save();
    /* Backdrop disc + brass ring. */
    ctx.fillStyle = P.navy;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = P.brassHi;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
    /* Clip everything to the disc. */
    ctx.beginPath();
    ctx.arc(x, y, r - 1, 0, Math.PI * 2);
    ctx.clip();

    var k = r / 34; /* scale factor off the base drawing */
    ctx.translate(x, y + 4 * k);
    ctx.scale(k, k);

    /* Face + beard + cap, drawn large. */
    ctx.fillStyle = P.skin;
    ctx.beginPath();
    ctx.arc(0, -6, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = P.beard;
    ctx.beginPath();
    ctx.ellipse(0, 20, 22, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-11, 30, 8, 7, 0.3, 0, Math.PI * 2);
    ctx.ellipse(11, 30, 8, 7, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = P.cap;
    ctx.beginPath();
    ctx.ellipse(0, -24, 26, 11, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = P.capDark;
    ctx.beginPath();
    ctx.moveTo(6, -27);
    ctx.lineTo(34, -20);
    ctx.lineTo(6, -17);
    ctx.closePath();
    ctx.fill();
    /* Nose. */
    ctx.fillStyle = P.skinShadow;
    ctx.beginPath();
    ctx.arc(7, -2, 4, 0, Math.PI * 2);
    ctx.fill();

    /* Expression: eyes, brows, mouth. */
    ctx.strokeStyle = '#2c1c12';
    ctx.fillStyle = '#2c1c12';
    ctx.lineWidth = 1.8;
    if (expression === 'squinting') {
      ctx.beginPath();
      ctx.moveTo(-13, -8);
      ctx.lineTo(-4, -8);
      ctx.moveTo(4, -8);
      ctx.lineTo(13, -8);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-12, -2);
      ctx.lineTo(-5, -1);
      ctx.moveTo(5, -1);
      ctx.lineTo(12, -2);
      ctx.stroke();
    } else if (expression === 'spectacles') {
      ctx.beginPath();
      ctx.arc(-8, -8, 2, 0, Math.PI * 2);
      ctx.arc(8, -8, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = P.cream;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(-8, -8, 8, 0, Math.PI * 2);
      ctx.arc(8, -8, 8, 0, Math.PI * 2);
      ctx.stroke();
      /* Bridge between the lenses, arched over the nose. */
      ctx.beginPath();
      ctx.moveTo(-3, -12);
      ctx.quadraticCurveTo(0, -16, 3, -12);
      ctx.stroke();
      ctx.strokeStyle = '#2c1c12';
      ctx.beginPath();
      ctx.moveTo(-4, 4);
      ctx.quadraticCurveTo(0, 7, 4, 4);
      ctx.stroke();
    } else if (expression === 'nodding') {
      ctx.beginPath();
      ctx.arc(-8, -8, 2, 0, Math.PI * 2);
      ctx.arc(8, -8, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = P.cream;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(-8, -8, 8, 0, Math.PI * 2);
      ctx.arc(8, -8, 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#2c1c12';
      ctx.beginPath();
      ctx.moveTo(-5, 3);
      ctx.quadraticCurveTo(0, 8, 5, 3);
      ctx.stroke();
      /* Cap tipped in a nod. */
      ctx.fillStyle = P.cap;
      ctx.beginPath();
      ctx.ellipse(-2, -25, 26, 11, 0.08, Math.PI, 0);
      ctx.fill();
    } else { /* beaming */
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-8, -8, 4, Math.PI * 1.1, Math.PI * 1.9);
      ctx.arc(8, -8, 4, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      /* Raised happy brows. */
      ctx.beginPath();
      ctx.moveTo(-13, -16);
      ctx.quadraticCurveTo(-8, -19, -3, -16);
      ctx.moveTo(3, -16);
      ctx.quadraticCurveTo(8, -19, 13, -16);
      ctx.stroke();
      /* Wide open smile. */
      ctx.fillStyle = '#7e2c21';
      ctx.beginPath();
      ctx.arc(0, 5, 9, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = P.beard;
      ctx.beginPath();
      ctx.arc(0, 7, 5, 0, Math.PI);
      ctx.fill();
      /* Rosy cheeks. */
      ctx.fillStyle = 'rgba(166,61,47,0.45)';
      ctx.beginPath();
      ctx.arc(-15, 0, 4, 0, Math.PI * 2);
      ctx.arc(15, 0, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  return {
    drawMarlow: drawMarlow,
    drawCat: drawCat,
    drawPortrait: drawPortrait,
    /* Alias for the main loop's generic draw call. */
    draw: drawMarlow
  };
})();

/* Coordinator integration: main.js calls window.Character (capitalised). */
window.Character = character;
