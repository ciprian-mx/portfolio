/*
  Every sound here is synthesised with the Web Audio API: filtered noise for paper, short tones for
  clicks and chimes. No audio files, nothing to download, and it stays quiet until the first gesture.
*/
export function createAudio() {
  let ctx = null;
  let master = null;
  let noiseBuf = null;
  let muted = localStorage.getItem('nb-muted') === '1';
  let lastFlip = 0;
  const listeners = new Set();

  function init() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 4;
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.6;
    master.connect(comp).connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  }
  const unlock = () => {
    init();
    if (ctx && ctx.state === 'suspended') ctx.resume();
  };
  addEventListener('pointerdown', unlock, { capture: true });
  addEventListener('keydown', unlock, { capture: true });

  /* ---- building blocks ---- */
  function env(g, t, attack, peak, decay) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + Math.max(0.002, attack));
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.004, attack) + Math.max(0.01, decay));
  }
  function filt(type, f, q = 1) {
    const n = ctx.createBiquadFilter();
    n.type = type;
    n.frequency.value = f;
    n.Q.value = q;
    n.connect(master);
    return n;
  }
  function noise(t, dur, { type = 'bandpass', f0 = 1200, f1 = f0, q = 1, gain = 0.3, attack = 0.005, out = master, rate = 1 } = {}) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.playbackRate.value = rate;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain();
    env(g, t, attack, gain, dur - attack);
    src.connect(f).connect(g).connect(out);
    src.start(t, Math.random() * 1.5, dur + 0.1);
  }
  function tone(t, dur, { type = 'sine', f0 = 440, f1 = f0, gain = 0.2, attack = 0.005, out = master, vib = 0 } = {}) {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    if (vib) {
      const lfo = ctx.createOscillator();
      const lg = ctx.createGain();
      lfo.frequency.value = vib;
      lg.gain.value = f0 * 0.08;
      lfo.connect(lg).connect(o.frequency);
      lfo.start(t);
      lfo.stop(t + dur + 0.1);
    }
    const g = ctx.createGain();
    env(g, t, attack, gain, dur - attack);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + dur + 0.1);
  }

  /* ---- the sound palette ---- */
  const S = {
    flip(t) {
      const v = 0.85 + Math.random() * 0.3;
      noise(t, 0.34, { f0: 700 * v, f1: 2400 * v, q: 0.7, gain: 0.2, attack: 0.09 });
      noise(t + 0.24, 0.12, { type: 'lowpass', f0: 2000, f1: 500, q: 0.6, gain: 0.22 });
    },
    grab(t) {
      noise(t, 0.07, { type: 'highpass', f0: 2600, q: 0.7, gain: 0.1 });
    },
    release(t, turned) {
      noise(t, 0.24, { f0: 1300, f1: turned ? 2900 : 800, q: 0.8, gain: 0.16, attack: 0.04 });
      noise(t + 0.2, 0.1, { type: 'lowpass', f0: 1600, f1: 500, gain: 0.16 });
    },
    tab(t) {
      tone(t, 0.05, { type: 'triangle', f0: 1700, f1: 1100, gain: 0.06 });
      noise(t, 0.09, { f0: 3000, q: 1.2, gain: 0.1 });
    },
    fold(t) {
      for (let k = 0; k < 3; k++) noise(t + k * 0.07, 0.08, { f0: 2000 + k * 450, q: 2, gain: 0.1 });
    },
    unfold(t) {
      noise(t, 0.38, { f0: 700, f1: 2600, q: 0.8, gain: 0.14, attack: 0.06 });
      for (let k = 0; k < 2; k++) noise(t + 0.12 + k * 0.11, 0.05, { type: 'highpass', f0: 3000, gain: 0.07 });
    },
    switch(t) {
      noise(t, 0.03, { type: 'highpass', f0: 4200, gain: 0.22 });
      tone(t, 0.03, { type: 'square', f0: 2300, f1: 1700, gain: 0.04 });
      noise(t + 0.1, 0.03, { type: 'highpass', f0: 3000, gain: 0.12 });
    },
    sip(t) {
      noise(t, 0.5, { f0: 450, f1: 1300, q: 5, gain: 0.16, attack: 0.08 });
      tone(t + 0.48, 0.14, { f0: 190, f1: 120, gain: 0.07 });
    },
    quack(t) {
      const out = filt('bandpass', 1150, 2.5);
      tone(t, 0.15, { type: 'sawtooth', f0: 560, f1: 330, gain: 0.22, out });
      tone(t + 0.2, 0.18, { type: 'sawtooth', f0: 520, f1: 300, gain: 0.2, out });
    },
    squeak(t) {
      tone(t, 0.08, { f0: 2600, f1: 3500, gain: 0.05 });
      tone(t + 0.12, 0.1, { f0: 2900, f1: 3900, gain: 0.045 });
    },
    munch(t) {
      for (let k = 0; k < 6; k++) noise(t + k * 0.1, 0.06, { f0: 600 + Math.random() * 600, q: 1.4, gain: 0.16 });
    },
    buzz(t) {
      const out = filt('lowpass', 420, 0.8);
      tone(t, 0.24, { type: 'square', f0: 150, gain: 0.05, out });
      tone(t + 0.34, 0.24, { type: 'square', f0: 150, gain: 0.05, out });
    },
    click(t) {
      noise(t, 0.025, { type: 'highpass', f0: 3600, gain: 0.22 });
      tone(t, 0.02, { f0: 2900, gain: 0.035 });
    },
    thud(t) {
      tone(t, 0.26, { f0: 120, f1: 48, gain: 0.32 });
      noise(t, 0.1, { type: 'lowpass', f0: 700, gain: 0.18 });
    },
    rattle(t) {
      for (let k = 0; k < 7; k++) noise(t + k * 0.045 + Math.random() * 0.02, 0.03, { f0: 2400 + Math.random() * 2600, q: 3, gain: 0.11 });
    },
    roll(t) {
      noise(t, 0.75, { f0: 320, f1: 180, q: 1, gain: 0.12, attack: 0.05 });
    },
    tick(t) {
      tone(t, 0.02, { type: 'square', f0: 2200, gain: 0.035 });
    },
    shimmer(t) {
      [1319, 1568, 1976, 2637, 3136].forEach((f, k) => tone(t + k * 0.07, 0.9, { f0: f, gain: 0.045, attack: 0.01 }));
    },
    twist(t) {
      for (let k = 0; k < 3; k++) noise(t + k * 0.05, 0.03, { f0: 1800, q: 4, gain: 0.16 });
    },
    boing(t) {
      tone(t, 0.5, { f0: 170, f1: 440, gain: 0.14, vib: 14 });
    },
    crumple(t) {
      for (let k = 0; k < 14; k++) noise(t + Math.random() * 0.35, 0.03, { type: 'highpass', f0: 2000 + Math.random() * 3000, gain: 0.09 });
    },
    rustle(t) {
      noise(t, 0.6, { type: 'highpass', f0: 3000, f1: 5200, gain: 0.06, attack: 0.12 });
    },
    paper(t) {
      noise(t, 0.16, { f0: 2600, f1: 1400, q: 0.8, gain: 0.12 });
    },
    peel(t) {
      noise(t, 0.36, { f0: 1400, f1: 6200, q: 2, gain: 0.1, attack: 0.02 });
    },
    tear(t) {
      for (let k = 0; k < 10; k++) noise(t + k * 0.024, 0.03, { f0: 1800 + k * 220, q: 1.5, gain: 0.13 });
    },
    stamp(t) {
      tone(t, 0.12, { f0: 160, f1: 70, gain: 0.26 });
      noise(t, 0.05, { type: 'lowpass', f0: 1500, gain: 0.22 });
    },
    lift(t) {
      noise(t, 0.6, { f0: 280, f1: 1300, q: 0.7, gain: 0.11, attack: 0.16 });
    },
    drop(t) {
      noise(t, 0.4, { f0: 1100, f1: 300, q: 0.7, gain: 0.09, attack: 0.1 });
      tone(t + 0.36, 0.18, { f0: 110, f1: 60, gain: 0.22 });
    },
    slide(t) {
      noise(t, 0.26, { f0: 600, f1: 1500, q: 0.8, gain: 0.07, attack: 0.06 });
    },
    pop(t) {
      tone(t, 0.08, { f0: 380, f1: 900, gain: 0.1 });
    },
    egg(t) {
      [523, 659, 784, 1047].forEach((f, k) => tone(t + k * 0.085, 0.32, { type: 'triangle', f0: f, gain: 0.09 }));
    },
    type(t) {
      noise(t, 0.02, { f0: 2800 + Math.random() * 2200, q: 2, gain: 0.08 });
    },
    kick(t) {
      tone(t, 0.15, { f0: 160, f1: 60, gain: 0.28 });
      noise(t, 0.04, { type: 'lowpass', f0: 2200, gain: 0.2 });
    },
    goal(t) {
      noise(t, 1.3, { f0: 800, f1: 1300, q: 0.5, gain: 0.11, attack: 0.3 });
      S.egg(t + 0.1);
    },
    miss(t) {
      tone(t, 0.42, { type: 'triangle', f0: 320, f1: 150, gain: 0.09 });
    },
    error(t) {
      const out = filt('lowpass', 1300);
      tone(t, 0.12, { type: 'square', f0: 220, gain: 0.05, out });
      tone(t + 0.15, 0.22, { type: 'square', f0: 160, gain: 0.05, out });
    },
    ok(t) {
      tone(t, 0.1, { type: 'triangle', f0: 880, gain: 0.07 });
      tone(t + 0.09, 0.18, { type: 'triangle', f0: 1320, gain: 0.07 });
    },
    whoosh(t) {
      noise(t, 0.55, { f0: 400, f1: 3200, q: 0.7, gain: 0.11, attack: 0.16 });
    },
  };

  function play(name, arg) {
    if (muted || !ctx || ctx.state !== 'running') return;
    const fn = S[name];
    if (!fn) return;
    const t = ctx.currentTime + 0.005;
    if (name === 'flip') {
      // a riffle through many pages: don't stack twenty swooshes
      if (t - lastFlip < 0.07) return;
      lastFlip = t;
    }
    try {
      fn(t, arg);
    } catch (e) {
      /* never let a sound break the page */
    }
  }

  function setMuted(m) {
    muted = m;
    localStorage.setItem('nb-muted', m ? '1' : '0');
    if (master) master.gain.setTargetAtTime(m ? 0 : 0.6, ctx.currentTime, 0.03);
    listeners.forEach((fn) => fn(m));
  }

  return {
    play,
    setMuted,
    toggle: () => setMuted(!muted),
    get muted() {
      return muted;
    },
    onChange: (fn) => listeners.add(fn),
  };
}
