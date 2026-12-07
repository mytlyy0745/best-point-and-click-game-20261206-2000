/* Moth & Lantern — scene.js
 *
 * Paints the static lamp-room background once to an offscreen canvas
 * (one cached copy per lamp state) and blits it each frame. The moth is
 * the only per-frame element here: it flutters around the big lamp on a
 * fixed path, using window.__SHOT_TIME__ when a ?shot= preset is active
 * so screenshot frames are deterministic.
 *
 * Exports (global `scene`):
 *   scene.drawBackground(ctx, lampLit) — blit cached room + moth
 *   scene.drawLightCone(ctx, lampLit)  — amber radial glow when lit
 *
 * Plain 2D canvas, no images, no network. Palette is exact per DESIGN §b.
 */
var scene = (function () {
  'use strict';

  var W = 1280, H = 720;

  /* Exact palette — DESIGN §b. */
  var P = {
    wall: '#16323a', wallShadow: '#0d2027', wallEdge: '#2a4d57',
    amberCore: '#ffb347', amberMid: '#f07f13', amberDeep: '#7a3c06',
    brassHi: '#c9a227', brass: '#8a6d1f', brassShadow: '#5c4712',
    wood: '#6b4a2f', woodShadow: '#4a3220', woodHi: '#8a6844',
    rust: '#a63d2f', skin: '#e8c39a', beard: '#e8e4d8',
    sea: '#0a2e3d', shipLight: '#fff3c4',
    navy: '#101c26', cream: '#f2e8d5'
  };

  /* Lamp geometry — the focal point (DESIGN §b). */
  var LAMP = { x: 740, y: 170, w: 220, h: 260, cx: 850, cy: 300 };

  var cache = { lit: null, unlit: null };

  function flags() {
    return (window.GameState && window.GameState.flags) || {};
  }

  function nowSeconds() {
    if (typeof window.__SHOT_TIME__ === 'number') return window.__SHOT_TIME__;
    return performance.now() / 1000;
  }

  function rr(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  function ellipse(g, cx, cy, rx, ry) {
    g.beginPath();
    g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  }

  /* ---------- stone walls ---------- */

  function drawStoneWall(g, lampLit) {
    g.fillStyle = P.wall;
    g.fillRect(0, 0, W, 500);

    /* Stone block courses: offset rows, dark mortar lines. */
    g.strokeStyle = 'rgba(13,32,39,0.85)';
    g.lineWidth = 2;
    var rowH = 62, colW = 118;
    for (var row = 0; row < 9; row++) {
      var y = row * rowH;
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(W, y);
      g.stroke();
      var off = (row % 2) ? colW / 2 : 0;
      for (var x = -colW + off; x < W; x += colW) {
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x, y + rowH);
        g.stroke();
      }
      /* One lit edge per block, catching the lamp side. */
      g.fillStyle = 'rgba(42,77,87,0.35)';
      g.fillRect(0, y + 2, W, 3);
    }

    /* Cold shadow wash on the left, warm wash near the lamp when lit. */
    var cold = g.createLinearGradient(0, 0, 520, 0);
    cold.addColorStop(0, 'rgba(13,32,39,0.55)');
    cold.addColorStop(1, 'rgba(13,32,39,0)');
    g.fillStyle = cold;
    g.fillRect(0, 0, 520, 500);
    if (lampLit) {
      var warm = g.createRadialGradient(LAMP.cx, LAMP.cy, 60, LAMP.cx, LAMP.cy, 560);
      warm.addColorStop(0, 'rgba(255,179,71,0.20)');
      warm.addColorStop(1, 'rgba(255,179,71,0)');
      g.fillStyle = warm;
      g.fillRect(0, 0, W, 500);
    }
  }

  /* ---------- floor, rug, beams ---------- */

  function drawFloor(g, lampLit) {
    g.fillStyle = P.wood;
    g.fillRect(0, 470, W, 250);
    /* Plank seams + grain. */
    g.strokeStyle = P.woodShadow;
    g.lineWidth = 2;
    for (var y = 500; y < H; y += 34) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(W, y);
      g.stroke();
    }
    g.strokeStyle = 'rgba(74,50,32,0.6)';
    g.lineWidth = 1;
    for (var i = 0; i < 26; i++) {
      var gy = 480 + ((i * 53) % 230);
      var gx = (i * 173) % W;
      g.beginPath();
      g.moveTo(gx, gy);
      g.lineTo(gx + 90 + ((i * 37) % 60), gy + 2);
      g.stroke();
    }
    /* Warm pool of light on the floorboards when lit. */
    if (lampLit) {
      var pool = g.createRadialGradient(LAMP.cx, 620, 20, LAMP.cx, 620, 420);
      pool.addColorStop(0, 'rgba(255,179,71,0.28)');
      pool.addColorStop(1, 'rgba(255,179,71,0)');
      g.fillStyle = pool;
      g.fillRect(0, 470, W, 250);
    }
  }

  function drawRug(g) {
    /* Round braided rug, centre x 480-760, y 560-660 (DESIGN §b). */
    var rings = ['#7a3c06', '#a63d2f', '#8a6844', '#2a4d57', '#c9a227'];
    for (var i = 5; i >= 0; i--) {
      g.fillStyle = rings[i % rings.length];
      ellipse(g, 620, 610, 140 - i * 20, 52 - i * 7.5);
      g.fill();
    }
    g.strokeStyle = 'rgba(242,232,213,0.25)';
    g.lineWidth = 1;
    for (var j = 1; j < 6; j++) {
      ellipse(g, 620, 610, 140 - j * 20, 52 - j * 7.5);
      g.stroke();
    }
  }

  function drawBeams(g) {
    g.fillStyle = '#241a10';
    g.fillRect(0, 0, W, 34);
    g.fillStyle = P.woodShadow;
    var beamX = [120, 420, 760, 1080];
    for (var i = 0; i < beamX.length; i++) {
      g.fillRect(beamX[i], 0, 34, 52);
      g.fillStyle = P.woodHi;
      g.fillRect(beamX[i], 0, 4, 52);
      g.fillStyle = P.woodShadow;
    }
    g.fillStyle = 'rgba(13,32,39,0.5)';
    g.fillRect(0, 34, W, 10);
  }

  function drawHangingLamp(g) {
    /* Unlit brass oil lamp hanging from the ceiling, x 600-660, y 0-110. */
    g.strokeStyle = P.brassShadow;
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(630, 0);
    g.lineTo(630, 58);
    g.stroke();
    g.fillStyle = P.brass;
    g.beginPath();
    g.moveTo(612, 58);
    g.lineTo(648, 58);
    g.lineTo(642, 74);
    g.lineTo(618, 74);
    g.closePath();
    g.fill();
    g.fillStyle = P.brassShadow;
    ellipse(g, 630, 92, 22, 16);
    g.fill();
    g.fillStyle = P.wallShadow;
    ellipse(g, 630, 92, 15, 10);
    g.fill();
    g.fillStyle = P.brassHi;
    g.fillRect(628, 104, 4, 6);
  }

  /* ---------- arched window: sea, ship, rain ---------- */

  function drawShip(g, cx, cy, turned) {
    g.save();
    g.translate(cx, cy);
    if (turned) g.rotate(-0.35); /* 20 deg toward the channel. */
    g.fillStyle = '#1a1a1a';
    g.beginPath();
    g.moveTo(-26, 0);
    g.lineTo(26, 0);
    g.lineTo(18, 10);
    g.lineTo(-18, 10);
    g.closePath();
    g.fill();
    g.fillRect(-2, -26, 3, 26); /* mast */
    g.fillStyle = P.shipLight;
    g.beginPath();
    g.arc(0, -28, 4, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(255,243,196,0.25)';
    g.beginPath();
    g.arc(0, -28, 10, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  function drawWindow(g, lampLit) {
    var f = flags();
    /* Stone arch surround. */
    g.fillStyle = P.wallShadow;
    g.beginPath();
    g.moveTo(52, 392);
    g.lineTo(52, 170);
    g.arc(150, 170, 98, Math.PI, 0);
    g.lineTo(248, 392);
    g.lineTo(52, 392);
    g.closePath();
    g.fill();

    /* Glass: night sea gradient. */
    g.save();
    g.beginPath();
    g.moveTo(62, 380);
    g.lineTo(62, 172);
    g.arc(150, 172, 88, Math.PI, 0);
    g.lineTo(238, 380);
    g.closePath();
    g.clip();
    var sea = g.createLinearGradient(0, 110, 0, 380);
    sea.addColorStop(0, '#0d2027');
    sea.addColorStop(0.55, P.sea);
    sea.addColorStop(1, '#071e28');
    g.fillStyle = sea;
    g.fillRect(60, 100, 180, 290);
    /* Faint moon glow, upper left of the glass. */
    var moon = g.createRadialGradient(100, 150, 4, 100, 150, 60);
    moon.addColorStop(0, 'rgba(242,232,213,0.35)');
    moon.addColorStop(1, 'rgba(242,232,213,0)');
    g.fillStyle = moon;
    g.fillRect(60, 100, 180, 290);
    /* Sea horizon + swell lines. */
    g.strokeStyle = 'rgba(242,232,213,0.18)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(62, 296);
    g.lineTo(238, 296);
    g.stroke();
    g.beginPath();
    g.moveTo(80, 330);
    g.lineTo(150, 330);
    g.moveTo(120, 352);
    g.lineTo(220, 352);
    g.stroke();
    /* The freighter Meridian, steering for the rocks. */
    drawShip(g, 165, 292, lampLit);
    /* Rain streaks on the glass. */
    g.strokeStyle = 'rgba(200,220,230,0.35)';
    g.lineWidth = 1;
    var streaks = [[80, 130, 24], [120, 150, 30], [160, 120, 22], [200, 170, 28],
                   [95, 220, 26], [145, 250, 24], [190, 230, 30], [215, 140, 20]];
    for (var i = 0; i < streaks.length; i++) {
      var s = streaks[i];
      g.beginPath();
      g.moveTo(s[0], s[1]);
      g.lineTo(s[0] - 4, s[1] + s[2]);
      g.stroke();
      g.fillStyle = 'rgba(200,220,230,0.5)';
      g.beginPath();
      g.arc(s[0] - 4, s[1] + s[2], 1.5, 0, Math.PI * 2);
      g.fill();
    }
    /* Mullion bars. */
    g.strokeStyle = P.woodShadow;
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(150, 84);
    g.lineTo(150, 380);
    g.moveTo(62, 250);
    g.lineTo(238, 250);
    g.stroke();
    g.restore();

    /* Brass arch trim + sill. */
    g.strokeStyle = P.brass;
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(60, 382);
    g.lineTo(60, 172);
    g.arc(150, 172, 90, Math.PI, 0);
    g.lineTo(240, 382);
    g.stroke();
    g.fillStyle = P.wood;
    g.fillRect(48, 380, 204, 14);
    g.fillStyle = P.woodHi;
    g.fillRect(48, 380, 204, 3);

    /* Spectacles glint on the sill (DESIGN §d: x 150-210, y 300-340)
       until taken. A small inner ledge grounds the glint. */
    if (!f.spectaclesTaken) {
      var t = nowSeconds();
      var tw = 0.6 + 0.4 * Math.sin(t * 3);
      g.fillStyle = P.wood;
      g.fillRect(150, 332, 60, 6);
      g.fillStyle = P.woodHi;
      g.fillRect(150, 332, 60, 2);
      g.save();
      g.translate(180, 322);
      g.strokeStyle = P.brassHi;
      g.lineWidth = 2;
      g.beginPath();
      g.arc(-12, 0, 8, 0, Math.PI * 2);
      g.arc(12, 0, 8, 0, Math.PI * 2);
      g.stroke();
      g.beginPath();
      g.moveTo(-4, 0);
      g.lineTo(4, 0);
      g.stroke();
      g.strokeStyle = 'rgba(255,243,196,' + tw.toFixed(2) + ')';
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(-12, -12);
      g.lineTo(-12, 12);
      g.moveTo(-22, 0);
      g.lineTo(-2, 0);
      g.moveTo(12, -12);
      g.lineTo(12, 12);
      g.moveTo(2, 0);
      g.lineTo(22, 0);
      g.stroke();
      g.restore();
    }
  }

  /* ---------- tool shelf + desk ---------- */

  function drawShelf(g) {
    var f = flags();
    /* Two boards with brackets, x 1060-1240, y 150-340. */
    g.fillStyle = P.wood;
    g.fillRect(1056, 196, 188, 12);
    g.fillRect(1056, 306, 188, 12);
    g.fillStyle = P.woodHi;
    g.fillRect(1056, 196, 188, 3);
    g.fillRect(1056, 306, 188, 3);
    g.fillStyle = P.woodShadow;
    g.fillRect(1072, 208, 10, 26);
    g.fillRect(1218, 208, 10, 26);

    /* Jars on the top board. */
    var jars = [[1080, 158, 26, 38, '#2a4d57'], [1118, 164, 22, 32, '#4a3220'],
                [1150, 156, 28, 40, '#2a4d57']];
    for (var i = 0; i < jars.length; i++) {
      var j = jars[i];
      g.fillStyle = j[4];
      rr(g, j[0], j[1], j[2], j[3], 4);
      g.fill();
      g.fillStyle = P.brassHi;
      g.fillRect(j[0] + 2, j[1] - 4, j[2] - 4, 5);
      g.fillStyle = 'rgba(242,232,213,0.35)';
      g.fillRect(j[0] + 4, j[1] + 6, 3, j[3] - 12);
    }
    /* Rope coils on the lower board. */
    g.strokeStyle = '#b09a6a';
    g.lineWidth = 4;
    for (var r = 16; r > 4; r -= 5) {
      g.beginPath();
      g.arc(1200, 290, r, 0, Math.PI * 2);
      g.stroke();
    }
    /* Brass oil can, x 1100-1170, y 240-320, until taken. */
    if (!f.oilCanTaken) {
      g.fillStyle = P.brass;
      rr(g, 1106, 262, 44, 44, 6);
      g.fill();
      g.fillStyle = P.brassHi;
      g.fillRect(1106, 262, 44, 6);
      g.strokeStyle = P.brassShadow;
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(1150, 272);
      g.lineTo(1172, 250);
      g.stroke();
      g.beginPath();
      g.moveTo(1106, 272);
      g.arc(1100, 282, 12, Math.PI * 0.5, Math.PI * 1.5);
      g.stroke();
      g.fillStyle = 'rgba(255,243,196,0.8)';
      g.beginPath();
      g.arc(1120, 276, 3, 0, Math.PI * 2);
      g.fill();
    }
  }

  function drawDesk(g) {
    var f = flags();
    /* Small desk, x 1040-1230, y 470-620. */
    g.fillStyle = P.wood;
    g.fillRect(1040, 470, 190, 14);
    g.fillStyle = P.woodHi;
    g.fillRect(1040, 470, 190, 3);
    g.fillStyle = P.woodShadow;
    g.fillRect(1050, 484, 12, 136);
    g.fillRect(1208, 484, 12, 136);
    g.fillRect(1078, 500, 74, 54);
    g.fillStyle = P.brassHi;
    g.beginPath();
    g.arc(1115, 527, 4, 0, Math.PI * 2);
    g.fill();

    /* Open logbook. */
    g.fillStyle = P.cream;
    g.beginPath();
    g.moveTo(1150, 500);
    g.lineTo(1190, 496);
    g.lineTo(1190, 522);
    g.lineTo(1150, 526);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(1190, 496);
    g.lineTo(1222, 500);
    g.lineTo(1222, 526);
    g.lineTo(1190, 522);
    g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(16,28,38,0.6)';
    g.lineWidth = 1;
    for (var i = 0; i < 3; i++) {
      g.beginPath();
      g.moveTo(1156, 504 + i * 6);
      g.lineTo(1184, 502 + i * 6);
      g.moveTo(1196, 502 + i * 6);
      g.lineTo(1216, 504 + i * 6);
      g.stroke();
    }
    /* Cold mug. */
    g.fillStyle = '#5a6b74';
    rr(g, 1062, 496, 26, 30, 4);
    g.fill();
    g.strokeStyle = '#5a6b74';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(1090, 511, 8, -Math.PI / 2, Math.PI / 2);
    g.stroke();

    /* Matchbox, x 1080-1150, y 500-540, until taken. */
    if (!f.matchboxTaken) {
      g.fillStyle = '#a63d2f';
      rr(g, 1080, 516, 62, 26, 3);
      g.fill();
      g.fillStyle = P.cream;
      g.fillRect(1090, 522, 42, 14);
      g.fillStyle = '#101c26';
      g.font = 'bold 8px sans-serif';
      g.textAlign = 'center';
      g.fillText('SAFETY', 1111, 532);
      g.textAlign = 'left';
    }
  }

  /* ---------- the great brass lamp ---------- */

  function drawBigLamp(g, lampLit) {
    var f = flags();
    /* Cast-iron pedestal. */
    g.fillStyle = '#1c1c1c';
    g.fillRect(812, 430, 76, 18);
    g.fillRect(826, 448, 48, 22);
    g.fillStyle = '#2e2e2e';
    g.fillRect(812, 430, 76, 4);

    /* Halo when lit — painted behind the glass. */
    if (lampLit) {
      var halo = g.createRadialGradient(LAMP.cx, LAMP.cy, 40, LAMP.cx, LAMP.cy, 260);
      halo.addColorStop(0, 'rgba(255,179,71,0.55)');
      halo.addColorStop(0.5, 'rgba(240,127,19,0.22)');
      halo.addColorStop(1, 'rgba(240,127,19,0)');
      g.fillStyle = halo;
      g.fillRect(LAMP.x - 160, LAMP.y - 140, 540, 540);
    }

    /* Brass frame: base ring, dome, finial. */
    g.fillStyle = P.brassShadow;
    rr(g, 748, 408, 204, 24, 6);
    g.fill();
    g.fillStyle = P.brass;
    g.beginPath();
    g.moveTo(752, 200);
    g.quadraticCurveTo(850, 158, 948, 200);
    g.lineTo(948, 214);
    g.quadraticCurveTo(850, 176, 752, 214);
    g.closePath();
    g.fill();
    g.fillStyle = P.brassHi;
    g.beginPath();
    g.arc(850, 168, 9, 0, Math.PI * 2);
    g.fill();
    g.fillRect(847, 150, 6, 14);

    /* Glass prisms: tall vertical panels. */
    var panels = 5, pw = 36, gap = 4;
    var x0 = 756;
    for (var i = 0; i < panels; i++) {
      var px = x0 + i * (pw + gap);
      var grad = g.createLinearGradient(px, 0, px + pw, 0);
      if (lampLit) {
        grad.addColorStop(0, P.amberDeep);
        grad.addColorStop(0.45, P.amberMid);
        grad.addColorStop(0.55, P.amberCore);
        grad.addColorStop(1, P.amberDeep);
      } else {
        grad.addColorStop(0, '#0d2027');
        grad.addColorStop(0.45, '#1d4250');
        grad.addColorStop(0.55, '#16323a');
        grad.addColorStop(1, '#0a1a20');
      }
      g.fillStyle = grad;
      g.fillRect(px, 214, pw, 194);
      /* Prism highlight stripe. */
      g.fillStyle = lampLit
        ? 'rgba(255,243,196,0.5)'
        : 'rgba(120,160,175,0.25)';
      g.fillRect(px + 6, 214, 4, 194);
    }
    /* Brass dividers between panels. */
    g.fillStyle = P.brass;
    for (var d = 1; d < panels; d++) {
      g.fillRect(x0 + d * (pw + gap) - gap, 214, gap, 194);
    }
    g.fillStyle = P.brass;
    g.fillRect(748, 214, 8, 194);
    g.fillRect(944, 214, 8, 194);

    /* Oil sheen: amber tint at 30% once oiled. */
    if (f.lampOiled && !lampLit) {
      g.fillStyle = 'rgba(240,127,19,0.30)';
      g.fillRect(756, 214, 188, 194);
    }

    /* Fitted wick: thin white cord at the burner, x 820-880, y 400-430. */
    if (f.wickFitted) {
      g.strokeStyle = P.cream;
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(824, 428);
      g.quadraticCurveTo(850, 404, 878, 428);
      g.stroke();
      g.fillStyle = P.cream;
      g.beginPath();
      g.arc(850, 406, 3, 0, Math.PI * 2);
      g.fill();
    }
  }

  /* ---------- moth ---------- */

  function mothPosition(t, lampLit) {
    /* Flutter path circling the big lamp; spirals in once it is lit. */
    var r = lampLit ? 0.55 : 1;
    return {
      x: LAMP.cx + 95 * r * Math.cos(t * 0.7) + 14 * Math.sin(t * 2.3),
      y: LAMP.cy - 10 + 62 * r * Math.sin(t * 1.1) + 16 * Math.sin(t * 3.1)
    };
  }

  function drawMoth(g, lampLit) {
    var t = nowSeconds();
    var m = mothPosition(t, lampLit);
    var flap = Math.sin(t * 14) * 0.6;
    g.save();
    g.translate(m.x, m.y);
    g.rotate(Math.cos(t * 0.7) * 0.4);
    /* Wings: pale cream, fluttering. */
    g.fillStyle = lampLit ? '#ffe9b0' : '#cfc8b4';
    g.beginPath();
    g.ellipse(-5, -3 - flap * 3, 7, 4, -0.5 - flap * 0.4, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.ellipse(5, -3 - flap * 3, 7, 4, 0.5 + flap * 0.4, 0, Math.PI * 2);
    g.fill();
    /* Body + head. */
    g.fillStyle = '#3a2c1c';
    ellipse(g, 0, 1, 2.5, 5);
    g.fill();
    g.beginPath();
    g.arc(0, -5, 2, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  /* ---------- vignette + assembly ---------- */

  function drawVignette(g, lampLit) {
    var v = g.createRadialGradient(640, 340, 260, 640, 360, 780);
    v.addColorStop(0, 'rgba(13,32,39,0)');
    v.addColorStop(1, lampLit ? 'rgba(13,32,39,0.35)' : 'rgba(13,32,39,0.62)');
    g.fillStyle = v;
    g.fillRect(0, 0, W, H);
  }

  function buildBackground(lampLit) {
    var c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    var g = c.getContext('2d');
    drawStoneWall(g, lampLit);
    drawFloor(g, lampLit);
    drawBeams(g);
    drawWindow(g, lampLit);
    drawShelf(g);
    drawDesk(g);
    drawRug(g);
    drawHangingLamp(g);
    drawBigLamp(g, lampLit);
    drawVignette(g, lampLit);
    return c;
  }

  /* ---------- exports ---------- */

  var lastFlagsKey = null;

  function flagsKey() {
    var f = flags();
    return [f.spectaclesTaken, f.oilCanTaken, f.matchboxTaken,
            f.lampOiled, f.wickFitted].map(function (v) {
      return v ? '1' : '0';
    }).join('');
  }

  function drawBackground(ctx, lampLit) {
    /* Item flags change what is painted (oil can / matchbox / spectacles
       taken, wick fitted, lamp oiled) — rebuild the cache when they do. */
    var fk = flagsKey();
    if (fk !== lastFlagsKey) {
      cache.lit = null;
      cache.unlit = null;
      lastFlagsKey = fk;
    }
    var key = lampLit ? 'lit' : 'unlit';
    if (!cache[key]) cache[key] = buildBackground(lampLit);
    ctx.drawImage(cache[key], 0, 0);
    drawMoth(ctx, lampLit);
  }

  function drawLightCone(ctx, lampLit) {
    if (typeof lampLit === 'undefined') {
      lampLit = window.GameState && window.GameState.state === 'lit';
    }
    if (!lampLit) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    /* Radial flood from the lamp across the whole room. */
    var glow = ctx.createRadialGradient(LAMP.cx, LAMP.cy, 40, LAMP.cx, LAMP.cy, 620);
    glow.addColorStop(0, 'rgba(255,179,71,0.38)');
    glow.addColorStop(0.45, 'rgba(240,127,19,0.16)');
    glow.addColorStop(1, 'rgba(240,127,19,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
    /* Cone sweeping down-left toward the rug and Marlow. */
    var cone = ctx.createLinearGradient(LAMP.cx, LAMP.cy, 300, 660);
    cone.addColorStop(0, 'rgba(255,179,71,0.20)');
    cone.addColorStop(1, 'rgba(255,179,71,0)');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(LAMP.cx - 30, LAMP.cy + 60);
    ctx.lineTo(LAMP.cx + 30, LAMP.cy + 60);
    ctx.lineTo(330, 700);
    ctx.lineTo(120, 700);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /* The cached room is static per lamp state, but item flags (oil can /
     matchbox / spectacles taken, wick fitted, lamp oiled) change what is
     painted — drop the cache when flags change so the next blit is fresh. */
  function invalidate() {
    cache.lit = null;
    cache.unlit = null;
  }

  return {
    palette: P,
    lamp: LAMP,
    drawBackground: drawBackground,
    drawLightCone: drawLightCone,
    mothPosition: mothPosition,
    invalidate: invalidate,
    /* Aliases for the main loop's generic draw call. */
    draw: drawBackground
  };
})();

/* Coordinator integration: main.js calls window.Scene (capitalised). */
window.Scene = scene;
