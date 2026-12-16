/*
 * Audio-Graph: zwei Deck-Kanäle -> einfacher 2-Kanal-Mixer -> Master.
 * Kanal: Worklet -> Trim -> EQ (Low/Mid/Hi) -> Color-Filter (HPF/LPF) -> Kanalfader -> Crossfader -> Master
 */
class AudioEngine {
  async init() {
    this.ctx = new AudioContext({ latencyHint: 'interactive' });
    const src = '(' + deckProcessorModule.toString() + ')();';
    const url = URL.createObjectURL(new Blob([src], { type: 'application/javascript' }));
    await this.ctx.audioWorklet.addModule(url);

    this.master = this.ctx.createGain();
    this.master.gain.value = 0.8;
    this.limiter = this.ctx.createDynamicsCompressor();
    this.limiter.threshold.value = -3;
    this.limiter.ratio.value = 12;
    this.masterAnalyser = this.ctx.createAnalyser();
    this.masterAnalyser.fftSize = 1024;
    this.master.connect(this.limiter);
    this.limiter.connect(this.masterAnalyser);
    this.masterAnalyser.connect(this.ctx.destination);

    this.channels = [this.createChannel(), this.createChannel()];
    this.xfade = 0;
    this.setCrossfader(0);
  }

  get sampleRate() {
    return this.ctx.sampleRate;
  }

  createChannel() {
    const c = this.ctx;
    const node = new AudioWorkletNode(c, 'deck-processor', {
      numberOfInputs: 0,
      numberOfOutputs: 1,
      outputChannelCount: [2],
    });
    const trim = c.createGain();
    const low = c.createBiquadFilter();
    low.type = 'lowshelf';
    low.frequency.value = 250;
    const mid = c.createBiquadFilter();
    mid.type = 'peaking';
    mid.frequency.value = 1000;
    mid.Q.value = 0.7;
    const hi = c.createBiquadFilter();
    hi.type = 'highshelf';
    hi.frequency.value = 3500;
    const hpf = c.createBiquadFilter();
    hpf.type = 'highpass';
    hpf.frequency.value = 10;
    hpf.Q.value = 0.9;
    const lpf = c.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.value = 22000;
    lpf.Q.value = 0.9;
    const fader = c.createGain();
    const xf = c.createGain();
    const analyser = c.createAnalyser();
    analyser.fftSize = 1024;

    node.connect(trim);
    trim.connect(low);
    low.connect(mid);
    mid.connect(hi);
    hi.connect(hpf);
    hpf.connect(lpf);
    lpf.connect(analyser);
    lpf.connect(fader);
    fader.connect(xf);
    xf.connect(this.master);
    fader.gain.value = 0.8;

    return { node, trim, low, mid, hi, hpf, lpf, fader, xf, analyser, buf: new Float32Array(1024) };
  }

  _p(param, v) {
    param.setTargetAtTime(v, this.ctx.currentTime, 0.015);
  }

  // v: -1..1 (0 = neutral)
  setEq(ch, band, v) {
    const db = v >= 0 ? v * 6 : v * 30;
    this._p(this.channels[ch][band].gain, db);
  }

  setTrim(ch, v) {
    this._p(this.channels[ch].trim.gain, Math.pow(10, (v * 12) / 20));
  }

  // Color/Filter: links Tiefpass, rechts Hochpass
  setFilter(ch, v) {
    const c = this.channels[ch];
    if (v < -0.02) {
      const f = 22000 * Math.pow(150 / 22000, -v);
      this._p(c.lpf.frequency, f);
      this._p(c.hpf.frequency, 10);
    } else if (v > 0.02) {
      const f = 10 * Math.pow(8000 / 10, v);
      this._p(c.hpf.frequency, f);
      this._p(c.lpf.frequency, 22000);
    } else {
      this._p(c.lpf.frequency, 22000);
      this._p(c.hpf.frequency, 10);
    }
  }

  setFader(ch, v) {
    this._p(this.channels[ch].fader.gain, v * v);
  }

  // -1 = nur Kanal 1, +1 = nur Kanal 2
  setCrossfader(v) {
    this.xfade = v;
    const x = (v + 1) / 2;
    this._p(this.channels[0].xf.gain, Math.cos((x * Math.PI) / 2));
    this._p(this.channels[1].xf.gain, Math.sin((x * Math.PI) / 2));
  }

  setMaster(v) {
    this._p(this.master.gain, v);
  }

  level(ch) {
    const a = ch === 'master' ? this.masterAnalyser : this.channels[ch].analyser;
    const buf = ch === 'master' ? (this._mbuf ||= new Float32Array(1024)) : this.channels[ch].buf;
    a.getFloatTimeDomainData(buf);
    let s = 0;
    for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
    return Math.sqrt(s / buf.length);
  }
}
