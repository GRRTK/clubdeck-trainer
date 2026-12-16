/*
 * Eingebaute Demo-Tracks: werden beim Start per Web Audio synthetisiert (keine Dateien nötig).
 * Aufbau wie ein typischer Club-Track in 8/16-Takt-Phrasen: Intro, Groove, Main, Break, Drop, Outro.
 * Ideal zum Üben von Cues an Phrasenanfängen, Loops im Intro/Outro und Beatmatching.
 */
const DemoTracks = (() => {
  const SPECS = [
    {
      title: 'Neon Tram',
      artist: 'ClubDeck Demo',
      bpm: 122,
      key: 'Am',
      root: 57,
      prog: [[0, 'm'], [-4, 'M'], [3, 'M'], [-2, 'M']],
    },
    {
      title: 'Concrete Bloom',
      artist: 'ClubDeck Demo',
      bpm: 125,
      key: 'Fm',
      root: 53,
      prog: [[0, 'm'], [-4, 'M'], [-2, 'M'], [-5, 'M']],
    },
    {
      title: 'Late Signal',
      artist: 'ClubDeck Demo',
      bpm: 128,
      key: 'Dm',
      root: 50,
      prog: [[0, 'm'], [3, 'M'], [-2, 'M'], [-4, 'M']],
    },
  ];

  // Abschnitte in Takten
  const SECTIONS = [
    { name: 'Intro', bars: 16, kick: 1, hat: 1 },
    { name: 'Groove', bars: 16, kick: 1, hat: 2, bass: 1, clap: 1 },
    { name: 'Main', bars: 16, kick: 1, hat: 2, bass: 1, clap: 1, stab: 1 },
    { name: 'Break', bars: 8, hat: 1, pad: 1, roll: 1 },
    { name: 'Drop', bars: 16, kick: 1, hat: 2, bass: 1, clap: 1, stab: 1, pad: 1 },
    { name: 'Outro', bars: 16, kick: 1, hat: 1 },
  ];

  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  // Rendert nur ein kurzes Muster pro Abschnitt und setzt den Track daraus zusammen (schnell).
  async function render(spec, sampleRate) {
    const barLen = (60 / spec.bpm) * 4 * sampleRate;
    const totalBars = SECTIONS.reduce((a, s) => a + s.bars, 0);
    const total = Math.ceil(totalBars * barLen + sampleRate);
    const chunks = await Promise.all(SECTIONS.map((sec) => renderChunk(spec, sec, sec.roll ? sec.bars : 4, sampleRate)));
    const out = new AudioBuffer({ numberOfChannels: 2, length: total, sampleRate });
    let barIdx = 0;
    SECTIONS.forEach((sec, si) => {
      const chunk = chunks[si];
      const cb = sec.roll ? sec.bars : 4;
      for (let b = 0; b < sec.bars; b += cb, barIdx += cb) {
        const off = Math.round(barIdx * barLen);
        for (let c = 0; c < 2; c++) {
          const src = chunk.getChannelData(c);
          const n = Math.min(src.length, total - off, Math.round(cb * barLen));
          out.getChannelData(c).set(src.subarray(0, n), off);
        }
      }
    });
    return out;
  }

  async function renderChunk(spec, sec, bars, sampleRate) {
    const beat = 60 / spec.bpm;
    const bar = beat * 4;
    const dur = bars * bar;
    const ctx = new OfflineAudioContext(2, Math.ceil(dur * sampleRate), sampleRate);

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 4;
    const master = ctx.createGain();
    master.gain.value = 0.55;
    master.connect(comp);
    comp.connect(ctx.destination);

    const noise = ctx.createBuffer(1, sampleRate, sampleRate);
    const nd = noise.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

    const bus = (type, freq, q, gain) => {
      const f = ctx.createBiquadFilter();
      f.type = type;
      f.frequency.value = freq;
      f.Q.value = q;
      const g = ctx.createGain();
      g.gain.value = gain;
      f.connect(g);
      g.connect(master);
      return f;
    };
    const hatBus = bus('highpass', 7500, 0.7, 0.35);
    const clapBus = bus('bandpass', 1300, 0.9, 0.9);
    const bassBus = bus('lowpass', 520, 5, 0.5);
    const padBus = bus('lowpass', 1600, 0.7, 0.16);
    const stabBus = bus('lowpass', 2600, 1, 0.2);
    // Echo für die Stabs
    const dly = ctx.createDelay(2);
    dly.delayTime.value = beat * 0.75;
    const fb = ctx.createGain();
    fb.gain.value = 0.35;
    stabBus.connect(dly);
    dly.connect(fb);
    fb.connect(dly);
    const dlyOut = ctx.createGain();
    dlyOut.gain.value = 0.12;
    dly.connect(dlyOut);
    dlyOut.connect(master);

    function kick(t) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.setValueAtTime(150, t);
      o.frequency.exponentialRampToValueAtTime(44, t + 0.13);
      g.gain.setValueAtTime(1.0, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      o.connect(g);
      g.connect(master);
      o.start(t);
      o.stop(t + 0.5);
    }
    function noiseHit(t, dest, vol, decay) {
      const s = ctx.createBufferSource();
      s.buffer = noise;
      const g = ctx.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + decay);
      s.connect(g);
      g.connect(dest);
      s.start(t, Math.random() * 0.5);
      s.stop(t + decay + 0.02);
    }
    function bass(t, midi, len) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = mtof(midi);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.8, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.001, t + len);
      o.connect(g);
      g.connect(bassBus);
      o.start(t);
      o.stop(t + len + 0.02);
    }
    function chord(rootMidi, quality) {
      return [rootMidi, rootMidi + (quality === 'm' ? 3 : 4), rootMidi + 7];
    }
    function pad(t, notes, len) {
      for (const m of notes) {
        for (const det of [-7, 7]) {
          const o = ctx.createOscillator();
          o.type = 'sawtooth';
          o.frequency.value = mtof(m);
          o.detune.value = det;
          const g = ctx.createGain();
          g.gain.setValueAtTime(0, t);
          g.gain.linearRampToValueAtTime(0.25, t + len * 0.4);
          g.gain.linearRampToValueAtTime(0, t + len);
          o.connect(g);
          g.connect(padBus);
          o.start(t);
          o.stop(t + len + 0.02);
        }
      }
    }
    function stab(t, notes) {
      for (const m of notes) {
        const o = ctx.createOscillator();
        o.type = 'square';
        o.frequency.value = mtof(m + 12);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.3, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        o.connect(g);
        g.connect(stabBus);
        o.start(t);
        o.stop(t + 0.2);
      }
    }

    {
      for (let b = 0; b < bars; b++) {
        const t0 = b * bar;
        const [off, q] = spec.prog[b % 4];
        const croot = spec.root + off;
        for (let k = 0; k < 4; k++) {
          const tb = t0 + k * beat;
          if (sec.kick) kick(tb);
          if (sec.hat) noiseHit(tb + beat / 2, hatBus, 0.5, 0.16);
          if (sec.hat === 2) {
            noiseHit(tb + beat / 4, hatBus, 0.18, 0.04);
            noiseHit(tb + (beat * 3) / 4, hatBus, 0.22, 0.04);
          }
          if (sec.clap && (k === 1 || k === 3)) noiseHit(tb, clapBus, 0.8, 0.2);
          if (sec.bass) {
            bass(tb + beat / 2, croot - 12, beat * 0.42);
            if (k === 3) bass(tb + (beat * 3) / 4, croot, beat * 0.2);
          }
          if (sec.stab && (k === 1 || k === 3)) stab(tb + beat / 2, chord(croot, q));
        }
        if (sec.pad && b % 2 === 0) pad(t0, chord(croot, q), bar * 2);
        // Clap-Roll im letzten Break-Takt -> Spannungsaufbau vor dem Drop
        if (sec.roll && b === bars - 1) {
          for (let k = 0; k < 16; k++) noiseHit(t0 + (k * beat) / 4, clapBus, 0.15 + k * 0.04, 0.08);
        }
      }
    }

    return ctx.startRendering();
  }

  async function createAll(sampleRate) {
    const buffers = await Promise.all(SPECS.map((s) => render(s, sampleRate)));
    return SPECS.map((s, i) => ({ spec: s, buffer: buffers[i] }));
  }

  return { createAll, SPECS, SECTIONS };
})();
