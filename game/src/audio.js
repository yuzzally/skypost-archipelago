// Tiny WebAudio synth: no audio files, every sound is made here.
// Sounds only start after the player's first key or click, as browsers ask.
export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, slideTo) {
    if (muted || !ensure()) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  return {
    unlock: ensure,
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    step() {
      tone(180 + Math.random() * 60, 0.07, 'triangle', 0.03);
    },
    stamp() {
      tone(880, 0.14, 'sine', 0.12, 1320);
    },
    deliver() {
      tone(523, 0.16, 'triangle', 0.16);
      setTimeout(() => tone(659, 0.16, 'triangle', 0.16), 110);
      setTimeout(() => tone(784, 0.3, 'triangle', 0.18), 220);
    },
    discover() {
      tone(392, 0.35, 'sine', 0.14, 587);
    },
    board() {
      tone(240, 0.2, 'sawtooth', 0.05, 420);
    },
    boost() {
      tone(300, 0.35, 'sawtooth', 0.05, 760);
    },
    win() {
      [523, 659, 784, 1047].forEach((f, i) =>
        setTimeout(() => tone(f, 0.45, 'triangle', 0.18), i * 160));
    },
  };
}
