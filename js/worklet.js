/*
 * Audio-Thread eines Decks (AudioWorklet).
 * Die Funktion wird nie im Hauptthread ausgeführt: engine.js macht daraus einen
 * Blob und lädt ihn als Worklet-Modul. So läuft die App auch per Doppelklick (file://).
 *
 * Kann: variable Geschwindigkeit (auch rückwärts), Scratchen, Start/Brake-Rampen,
 * sample-genaue Loops, Slip-Schattenposition und Master Tempo (Key Lock) per
 * Overlap-Add-Timestretch.
 */
function deckProcessorModule() {
  const GRAIN = 2048;
  const HALF = GRAIN / 2;

  class DeckProcessor extends AudioWorkletProcessor {
    constructor() {
      super();
      this.L = null;
      this.R = null;
      this.len = 0;
      this.pos = 0; // Position in Samples (float)
      this.vel = 0; // aktuelle Geschwindigkeit (Samples pro Sample, negativ = rückwärts)
      this.playing = false;
      this.tempo = 1;
      this.bend = 0;
      this.dir = 1;
      this.touch = false; // Jog-Oberseite berührt (Scratch / Suche)
      this.scratchVel = 0;
      this.startTime = 0; // Sekunden bis volle Geschwindigkeit
      this.brakeTime = 0; // Sekunden bis Stillstand
      this.mt = false;
      this.mtOn = false;
      this.gPhase = 0;
      this.gA = 0;
      this.gB = 0;
      this.loopOn = false;
      this.loopStart = 0;
      this.loopEnd = 0;
      this.slipHold = false;
      this.slipPos = 0;
      this.ended = false;
      this.blocks = 0;
      this.win = new Float32Array(GRAIN);
      for (let i = 0; i < GRAIN; i++) this.win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / GRAIN);
      this.port.onmessage = (e) => this.onMessage(e.data);
    }

    onMessage(m) {
      if (m.type === 'load') {
        this.L = m.L;
        this.R = m.R || m.L;
        this.len = m.L.length;
        this.pos = m.pos || 0;
        this.vel = 0;
        this.playing = false;
        this.touch = false;
        this.loopOn = false;
        this.slipHold = false;
        this.slipPos = this.pos;
        this.ended = false;
        this.mtOn = false;
        this.report();
      } else if (m.type === 'set') {
        Object.assign(this, m.props);
      } else if (m.type === 'seek') {
        this.pos = Math.max(0, Math.min(m.pos, this.len - 2));
        this.mtOn = false;
        this.ended = false;
        if (!this.slipHold) this.slipPos = this.pos;
        this.report();
      } else if (m.type === 'slip') {
        if (m.on) {
          this.slipHold = true;
          this.slipPos = this.pos;
        } else {
          this.slipHold = false;
          if (m.ret) {
            this.pos = Math.max(0, Math.min(this.slipPos, this.len - 2));
            this.mtOn = false;
          }
          this.report();
        }
      }
    }

    report() {
      this.port.postMessage({ type: 'pos', pos: this.pos, vel: this.vel, slip: this.slipPos, t: currentTime });
    }

    read(buf, p) {
      const i = Math.floor(p);
      if (i < 0 || i >= this.len - 1) return 0;
      const a = buf[i];
      return a + (buf[i + 1] - a) * (p - i);
    }

    process(inputs, outputs) {
      const out = outputs[0];
      const oL = out[0];
      const oR = out[1] || out[0];
      const n = oL.length;
      if (!this.L || this.len < 2) {
        oL.fill(0);
        if (oR !== oL) oR.fill(0);
        return true;
      }
      const sr = sampleRate;
      const playVel = this.playing ? this.dir * this.tempo * (1 + this.bend) : 0;
      const loopLen = this.loopEnd - this.loopStart;
      const loopValid = this.loopOn && loopLen > 16;

      for (let i = 0; i < n; i++) {
        // --- Geschwindigkeit ---
        if (this.touch) {
          this.vel += (this.scratchVel - this.vel) * 0.006;
        } else {
          const slowing = Math.abs(playVel) < Math.abs(this.vel) || Math.sign(playVel) !== Math.sign(this.vel);
          const t = slowing ? this.brakeTime : this.startTime;
          if (t <= 0.001) {
            this.vel = playVel;
          } else {
            const step = 1 / (t * sr);
            const d = playVel - this.vel;
            this.vel += Math.abs(d) <= step ? d : Math.sign(d) * step;
          }
        }

        // --- Lesen ---
        let l;
        let r;
        const useMT = this.mt && !this.touch && this.vel > 0.05 && Math.abs(this.vel - 1) > 0.002;
        if (useMT) {
          if (!this.mtOn) {
            this.mtOn = true;
            this.gPhase = 0;
            this.gA = this.pos;
            this.gB = this.pos - HALF;
          }
          const wA = this.win[this.gPhase];
          const wB = this.win[(this.gPhase + HALF) % GRAIN];
          l = this.read(this.L, this.gA) * wA + this.read(this.L, this.gB) * wB;
          r = this.read(this.R, this.gA) * wA + this.read(this.R, this.gB) * wB;
          this.gA += 1;
          this.gB += 1;
          if (loopValid) {
            if (this.gA >= this.loopEnd) this.gA -= loopLen;
            if (this.gB >= this.loopEnd) this.gB -= loopLen;
          }
          this.gPhase++;
          if (this.gPhase >= GRAIN) this.gPhase = 0;
          if (this.gPhase === 0) this.gA = this.pos;
          else if (this.gPhase === HALF) this.gB = this.pos;
        } else {
          this.mtOn = false;
          l = this.read(this.L, this.pos);
          r = this.read(this.R, this.pos);
        }
        oL[i] = l;
        if (oR !== oL) oR[i] = r;

        // --- Weiter ---
        this.pos += this.vel;
        if (this.slipHold) {
          if (this.playing) this.slipPos += this.tempo;
        } else {
          this.slipPos = this.pos;
        }
        if (loopValid) {
          if (this.vel > 0 && this.pos >= this.loopEnd) this.pos -= loopLen;
          else if (this.vel < 0 && this.pos < this.loopStart) this.pos += loopLen;
        }
        if (this.pos < 0) {
          this.pos = 0;
          if (this.vel < 0) this.vel = 0;
        }
        if (this.pos >= this.len - 2) {
          this.pos = this.len - 2;
          this.vel = 0;
          if (this.playing && !this.ended) {
            this.ended = true;
            this.playing = false;
            this.port.postMessage({ type: 'ended' });
          }
        }
      }

      this.blocks++;
      if (this.blocks % 3 === 0) this.report();
      return true;
    }
  }

  registerProcessor('deck-processor', DeckProcessor);
}
