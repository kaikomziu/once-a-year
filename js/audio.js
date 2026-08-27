/* ONCE A YEAR — 音。控えめな鐘とアンビエント。既定はオフ。 */
(function () {
  "use strict";
  var KEY = "once-a-year:sound";
  var ctx = null, master = null, padNodes = null;
  var enabled = false;
  try { enabled = localStorage.getItem(KEY) === "1"; } catch (e) {}

  function ensure() {
    if (ctx) return;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.0;
    master.connect(ctx.destination);
  }

  function resume() { if (ctx && ctx.state === "suspended") ctx.resume(); }

  function ramp(param, to, time) {
    var t = ctx.currentTime;
    param.cancelScheduledValues(t);
    param.setValueAtTime(param.value, t);
    param.linearRampToValueAtTime(to, t + time);
  }

  function note(freq, start, dur, gain, type) {
    var o = ctx.createOscillator();
    var g = ctx.createGain();
    o.type = type || "sine";
    o.frequency.value = freq;
    g.gain.value = 0;
    o.connect(g); g.connect(master);
    var t = ctx.currentTime + start;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.start(t); o.stop(t + dur + 0.05);
  }

  function chime() {
    if (!enabled) return;
    ensure(); if (!ctx) return; resume();
    ramp(master.gain, 0.5, 0.2);
    // やわらかい上昇アルペジオ + オクターブ上の残響
    var seq = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    seq.forEach(function (f, i) { note(f, i * 0.12, 2.2 - i * 0.15, 0.12, "sine"); });
    note(261.63, 0, 3.2, 0.06, "triangle");
    note(392.00, 0.05, 3.0, 0.05, "sine");
    setTimeout(function () { if (!padOn) ramp(master.gain, padOn ? 0.5 : 0.0, 1.6); }, 2600);
  }

  var padOn = false;
  function pad(on) {
    ensure(); if (!ctx) return; resume();
    padOn = on;
    if (on && !padNodes) {
      padNodes = [];
      [110, 164.81, 220, 246.94].forEach(function (f, i) {
        var o = ctx.createOscillator();
        var g = ctx.createGain();
        var lfo = ctx.createOscillator();
        var lg = ctx.createGain();
        o.type = i % 2 ? "sine" : "triangle";
        o.frequency.value = f;
        lfo.frequency.value = 0.06 + i * 0.02;
        lg.gain.value = 0.015;
        lfo.connect(lg); lg.connect(g.gain);
        g.gain.value = 0.03;
        o.connect(g); g.connect(master);
        o.start(); lfo.start();
        padNodes.push(o, lfo);
      });
    }
    ramp(master.gain, on ? 0.5 : 0.0, 1.8);
  }

  function toggle() {
    enabled = !enabled;
    try { localStorage.setItem(KEY, enabled ? "1" : "0"); } catch (e) {}
    ensure(); resume();
    pad(enabled);
    return enabled;
  }

  window.OAY_AUDIO = {
    get enabled() { return enabled; },
    toggle: toggle,
    chime: chime,
    start: function () { if (enabled) { ensure(); resume(); pad(true); } }
  };
})();
