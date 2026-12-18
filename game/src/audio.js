// The court's voice, synthesised with WebAudio: no sound files, no assets. A few short envelopes
// for a card, a brace, a resonance, a hit and the two ends of a duel. Browsers keep audio asleep
// until a gesture, so the context is created on the first sound after a click or key.

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (muted) return null;
    if (context === null) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
    }
    if (context.state === 'suspended') context.resume();
    return context;
  }

  /** One shaped tone: `freq` to `freq + slide` over `dur` seconds. */
  function tone({ freq, slide = 0, dur = 0.16, type = 'sine', gain = 0.045, delay = 0 }) {
    const audio = ensure();
    if (audio === null) return;
    const start = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slide !== 0) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), start + dur);
    amp.gain.setValueAtTime(0.0001, start);
    amp.gain.exponentialRampToValueAtTime(gain, start + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(amp).connect(audio.destination);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  return {
    card() {
      tone({ freq: 420, slide: 160, dur: 0.1, type: 'triangle', gain: 0.035 });
    },
    brace() {
      tone({ freq: 260, slide: -60, dur: 0.22, type: 'sine', gain: 0.04 });
    },
    resonance() {
      tone({ freq: 660, dur: 0.18, type: 'triangle', gain: 0.04 });
      tone({ freq: 990, dur: 0.26, type: 'sine', gain: 0.035, delay: 0.07 });
    },
    hit() {
      tone({ freq: 130, slide: -60, dur: 0.3, type: 'sawtooth', gain: 0.05 });
    },
    win() {
      [523, 659, 784, 1046].forEach((freq, index) => tone({ freq, dur: 0.32, type: 'triangle', gain: 0.04, delay: index * 0.12 }));
    },
    lose() {
      [392, 330, 262, 196].forEach((freq, index) => tone({ freq, dur: 0.34, type: 'sine', gain: 0.045, delay: index * 0.14 }));
    },
    toggle() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
  };
}
