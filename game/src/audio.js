// Starlight Salvage — every sound is synthesised with WebAudio. No audio
// files, no network: a pickup blip that climbs with the combo, a golden
// chime, a hit thud, a wave fanfare and a game-over descent.
export function makeAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx === null) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, seconds, type, gain, when = 0, slideTo = null) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + seconds);
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(amp);
    amp.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.05);
  }

  function noise(seconds, gain, when = 0) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime + when;
    const len = Math.floor(ac.sampleRate * seconds);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const amp = ac.createGain();
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    src.connect(filter);
    filter.connect(amp);
    amp.connect(ac.destination);
    src.start(t0);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted: () => muted,
    pickup(combo) {
      const base = 520 + combo * 70;
      tone(base, 0.09, 'sine', 0.16);
      tone(base * 1.5, 0.12, 'sine', 0.1, 0.03);
    },
    golden() {
      tone(880, 0.12, 'sine', 0.16);
      tone(1174, 0.14, 'sine', 0.14, 0.07);
      tone(1568, 0.2, 'sine', 0.12, 0.14);
    },
    hit() {
      noise(0.28, 0.3);
      tone(140, 0.3, 'sawtooth', 0.18, 0, 55);
    },
    wave() {
      tone(523, 0.1, 'triangle', 0.14);
      tone(659, 0.1, 'triangle', 0.14, 0.09);
      tone(784, 0.16, 'triangle', 0.16, 0.18);
    },
    over() {
      tone(392, 0.22, 'triangle', 0.16);
      tone(311, 0.22, 'triangle', 0.16, 0.2);
      tone(233, 0.4, 'triangle', 0.16, 0.4);
    },
    click() {
      tone(700, 0.05, 'square', 0.06);
    },
  };
}
