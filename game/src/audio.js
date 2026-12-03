// All sound is synthesised with WebAudio: no audio files, no network.
// A short pentatonic pluck for typing, an ascending arpeggio for a climb,
// a low buzz for a wrong guess, a fanfare for the summit, and a tick when
// the rope is nearly out.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (!context) {
      try {
        context = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        context = null;
      }
    }
    if (context && context.state === 'suspended') context.resume();
    return context;
  }

  function tone(freq, when, length, type, gain) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(0, ctx.currentTime + when);
    amp.gain.linearRampToValueAtTime(gain, ctx.currentTime + when + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + when + length);
    osc.connect(amp).connect(ctx.destination);
    osc.start(ctx.currentTime + when);
    osc.stop(ctx.currentTime + when + length + 0.05);
  }

  return {
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    /** A soft click for each typed letter. */
    type() {
      tone(660, 0, 0.06, 'sine', 0.08);
    },
    /** A wrong guess: one low buzz. */
    wrong() {
      tone(140, 0, 0.22, 'sawtooth', 0.1);
      tone(110, 0.02, 0.22, 'sawtooth', 0.08);
    },
    /** A climbed step: three rising notes, one per letter climbed. */
    climb(steps) {
      const notes = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
      const count = Math.min(3 + steps, notes.length);
      for (let i = 0; i < count; i += 1) tone(notes[i], i * 0.07, 0.16, 'triangle', 0.14);
    },
    /** A landing (flat step): two level notes. */
    land() {
      tone(440, 0, 0.14, 'triangle', 0.12);
      tone(440, 0.12, 0.14, 'triangle', 0.12);
    },
    /** The summit: a five-note fanfare. */
    summit() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      notes.forEach((freq, i) => tone(freq, i * 0.11, 0.3, 'triangle', 0.16));
      tone(261.63, 0, 0.6, 'sine', 0.08);
    },
    /** The rope is nearly out: a tick each second. */
    tick() {
      tone(980, 0, 0.05, 'square', 0.05);
    },
    /** The game starts: a single warm note. */
    start() {
      tone(392, 0, 0.18, 'triangle', 0.12);
      tone(523.25, 0.09, 0.18, 'triangle', 0.12);
    },
  };
}
