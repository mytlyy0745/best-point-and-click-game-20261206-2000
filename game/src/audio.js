// audio.js — Moth & Lantern
// WebAudio synthesized sounds only: no audio files, no network.
// The AudioContext is created lazily on the first user gesture
// (autoplay policy). Every exported function is safe to call before
// the context exists (it no-ops) and never throws.
//
// Exported: click(), clink(), glug(), strike(), chord(), mrrp(),
// setMuted(m), isMuted(). Ambient (low drone + soft rain) starts
// quietly on first gesture and follows the mute flag.

var AudioSys = (function () {
  'use strict';

  var ctx = null;        // AudioContext, created lazily
  var master = null;     // master gain (mute lives here)
  var muted = false;
  var ambientOn = false; // drone + rain started once
  var rainTimer = null;

  // Create (or resume) the context. Returns the context, or null if
  // audio is unavailable / still suspended (no gesture yet).
  function ensure() {
    try {
      if (!ctx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = muted ? 0 : 0.9;
        master.connect(ctx.destination);
        startAmbient();
      }
      if (ctx.state === 'suspended') ctx.resume();
      if (ctx.state !== 'running') return null;
      return ctx;
    } catch (e) { return null; }
  }

  // One oscillator blip with an exponential decay envelope.
  function tone(freq, dur, type, vol, when, slideTo) {
    var c = ensure();
    if (!c) return;
    try {
      var t = c.currentTime + (when || 0);
      var o = c.createOscillator();
      var g = c.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(master);
      o.start(t); o.stop(t + dur + 0.05);
    } catch (e) { /* never throw */ }
  }

  // Short burst of filtered noise (match strike, rain drops).
  function noise(dur, vol, filterFreq, type, when) {
    var c = ensure();
    if (!c) return;
    try {
      var t = c.currentTime + (when || 0);
      var len = Math.max(1, Math.floor(c.sampleRate * dur));
      var buf = c.createBuffer(1, len, c.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      var src = c.createBufferSource();
      src.buffer = buf;
      var f = c.createBiquadFilter();
      f.type = type || 'bandpass';
      f.frequency.value = filterFreq || 3000;
      var g = c.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f); f.connect(g); g.connect(master);
      src.start(t);
    } catch (e) { /* never throw */ }
  }

  // --- Ambient: very quiet low drone + occasional soft rain patter ---
  function startAmbient() {
    if (ambientOn || !ctx) return;
    ambientOn = true;
    try {
      // Low drone: two detuned sines through a lowpass, barely audible.
      var g = ctx.createGain();
      g.gain.value = 0.018;
      var f = ctx.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = 220;
      [55, 55.6, 110.3].forEach(function (fr) {
        var o = ctx.createOscillator();
        o.type = 'sine'; o.frequency.value = fr;
        o.connect(f); o.start();
      });
      f.connect(g); g.connect(master);
      // Rain: one soft drop every 0.4–1.4 s while the page lives.
      var drop = function () {
        if (!muted) noise(0.06, 0.012, 1800 + Math.random() * 2400, 'bandpass');
        rainTimer = setTimeout(drop, 400 + Math.random() * 1000);
      };
      rainTimer = setTimeout(drop, 600);
    } catch (e) { /* ambient is optional */ }
  }

  return {
    // Generic UI click: short warm tick.
    click: function () { tone(660, 0.07, 'triangle', 0.12); },

    // Spectacles: a bright metallic tick (high sine + faint ring).
    clink: function () {
      tone(2093, 0.18, 'sine', 0.14);
      tone(2637, 0.12, 'sine', 0.07, 0.01);
    },

    // Oil: two low glugs, the second a touch deeper.
    glug: function () {
      tone(180, 0.16, 'sine', 0.22, 0, 90);
      tone(140, 0.2, 'sine', 0.22, 0.22, 70);
    },

    // Match: noise burst, then a soft flare pop.
    strike: function () {
      noise(0.22, 0.25, 4200, 'highpass');
      tone(320, 0.1, 'sine', 0.1, 0.05, 520);
    },

    // Win: three ascending notes (C–E–G), warm and slow.
    chord: function () {
      tone(523.25, 0.7, 'triangle', 0.16, 0);
      tone(659.25, 0.7, 'triangle', 0.16, 0.18);
      tone(783.99, 1.1, 'triangle', 0.18, 0.36);
    },

    // Cat: a soft two-tone mew, rising then falling.
    mrrp: function () {
      tone(540, 0.16, 'sine', 0.12, 0, 720);
      tone(620, 0.2, 'sine', 0.09, 0.16, 460);
    },

    // Mute toggle: silences master gain (ambient included).
    setMuted: function (m) {
      muted = !!m;
      try {
        if (master) master.gain.value = muted ? 0 : 0.9;
      } catch (e) { /* never throw */ }
    },

    isMuted: function () { return muted; }
  };
})();

// Plain-script build: expose the exact function names globally so
// main.js / puzzles.js can call click(), clink(), etc. directly.
var click = AudioSys.click;
var clink = AudioSys.clink;
var glug = AudioSys.glug;
var strike = AudioSys.strike;
var chord = AudioSys.chord;
var mrrp = AudioSys.mrrp;
var setMuted = AudioSys.setMuted;
var isMuted = AudioSys.isMuted;

/* Coordinator integration: main.js calls sounds via window.Audio. */
window.Audio = AudioSys;
