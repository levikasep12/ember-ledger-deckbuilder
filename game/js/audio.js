// Ember Ledger — synthesized sound, no audio files.
'use strict';
const Sound = (() => {
  let ctx = null, muted = false;
  function ensure() {
    if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { /* no audio */ } }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, gain, slideTo) {
    if (muted || !ensure()) return;
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain || 0.08, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, gain, freq) {
    if (muted || !ensure()) return;
    const t = ctx.currentTime, len = Math.max(1, ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq || 900;
    const g = ctx.createGain(); g.gain.value = gain || 0.12;
    src.connect(f).connect(g).connect(ctx.destination); src.start(t);
  }
  return {
    toggle() { muted = !muted; return muted; },
    get muted() { return muted; },
    card() { noise(0.12, 0.05, 2400); },
    hit() { noise(0.16, 0.16, 700); tone(140, 0.16, 'triangle', 0.1, 70); },
    hurt() { tone(220, 0.22, 'sawtooth', 0.07, 110); },
    block() { tone(520, 0.1, 'square', 0.045); tone(780, 0.14, 'square', 0.035); },
    coin() { tone(1180, 0.09, 'sine', 0.07); setTimeout(() => tone(1560, 0.14, 'sine', 0.07), 70); },
    death() { tone(320, 0.5, 'triangle', 0.1, 60); noise(0.4, 0.08, 500); },
    heal() { tone(660, 0.18, 'sine', 0.06); setTimeout(() => tone(880, 0.24, 'sine', 0.06), 110); },
    power() { tone(440, 0.3, 'triangle', 0.08, 880); },
    win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.34, 'triangle', 0.09), i * 140)); },
    lose() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle', 0.09), i * 170)); },
  };
})();
