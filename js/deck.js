/*
 * Deck-Logik: bildet das Verhalten eines Club-Players nach.
 * CUE (Back Cue, Cue setzen, Cue-Vorhören), Hot Cues, Memory Cues, Loops (inkl. Adjust),
 * Beat Jump, Slip, Reverse, Tempo/Range/Master Tempo, Beat Sync & Master, Jog (Vinyl/CDJ).
 */
const HOTCUE_COLORS = ['#34d399', '#2dd4bf', '#60a5fa', '#a78bfa', '#f472b6', '#f87171', '#fb923c', '#facc15'];
const HOTCUE_NAMES = 'ABCDEFGH'.split('');
const TEMPO_RANGES = [6, 10, 16, 100];
const BEAT_JUMP_SIZES = [1, 2, 4, 8, 16, 32];

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrapHalf = (d) => d - Math.round(d);

class Deck {
  constructor(app, index) {
    this.app = app;
    this.index = index;
    this.ch = app.engine.channels[index];
    this.node = this.ch.node;
    this.sr = app.engine.sampleRate;
    this.node.port.onmessage = (e) => this.onWorklet(e.data);

    this.track = null;
    this.playing = false;
    this.cuePos = 0;
    this.hotcues = new Array(8).fill(null);
    this.memCues = [];
    this.loop = { start: 0, end: 0, active: false, beats: 0, pendingIn: false };
    this.adjust = null; // 'in' | 'out'
    this.adjustUntil = 0;

    this.tempoSlider = 0; // -1..1 (unten = +)
    this.rangeIdx = 1; // ±10 %
    this.masterTempo = false;
    this.tempoReset = false;
    this.synced = false;
    this.quantize = true;
    this.slip = false;
    this.slipReason = null;
    this.reverse = false;
    this.jogMode = 'vinyl';
    this.jogSens = 1;
    this.vinylStart = 0; // 0..1
    this.vinylBrake = 0; // 0..1
    this.timeMode = 'remain';
    this.autoCue = true;
    this.beatJumpSize = 4;
    this.zoom = 8; // sichtbare Sekunden im Wellenform-Zoom

    this.cueHeld = false;
    this.cuePreview = false;
    this.hotPreview = false;
    this.heldHot = -1;
    this.playLatch = false;
    this.deleteHeld = false;
    this.calledMem = -1;
    this.searchTimer = null;

    this.est = { pos: 0, vel: 0, t: 0, slip: 0 };
    this.jog = { mode: null, bend: 0, lastMove: 0, held: false };
    this.syncBend = 0;
    this.lastRateKey = '';
    this.toastMsg = null;
  }

  // ---------- Infrastruktur ----------
  get ctx() {
    return this.app.engine.ctx;
  }
  get len() {
    return this.track ? this.track.buffer.length : 0;
  }
  post(m, transfer) {
    this.node.port.postMessage(m, transfer || []);
  }
  set(props) {
    this.post({ type: 'set', props });
  }
  emit(type, detail = {}) {
    this.app.bus.emit({ deck: this, type, ...detail });
  }
  toast(msg) {
    this.toastMsg = { msg, until: performance.now() + 2200 };
  }

  onWorklet(m) {
    if (m.type === 'pos') {
      this.est = { pos: m.pos, vel: m.vel, t: m.t, slip: m.slip };
    } else if (m.type === 'ended') {
      this.playing = false;
      this.cuePreview = false;
      this.hotPreview = false;
      this.emit('ended');
      this.app.masterCheck();
    }
  }

  pos() {
    if (!this.track) return 0;
    const e = this.est;
    let p = e.pos + e.vel * Math.max(0, this.ctx.currentTime - e.t) * this.sr;
    const L = this.loop;
    if (L.active && L.end > L.start) {
      const ll = L.end - L.start;
      if (e.vel > 0 && p >= L.end) p = L.start + ((p - L.end) % ll);
      else if (e.vel < 0 && p < L.start) p = L.end - ((L.start - p) % ll);
    }
    return clamp(p, 0, this.len - 2);
  }
  posSec() {
    return this.pos() / this.sr;
  }

  seek(p) {
    if (!this.track) return;
    p = clamp(p, 0, this.len - 2);
    this.est = { pos: p, vel: this.est.vel, t: this.ctx.currentTime, slip: p };
    this.post({ type: 'seek', pos: p });
  }

  hardStop() {
    this.playing = false;
    this.est.vel = 0;
    this.set({ playing: false, vel: 0 });
  }

  // ---------- Beatgrid ----------
  get bpm() {
    return this.track ? this.track.bpm : 0;
  }
  beatLen() {
    return (60 / this.bpm) * this.sr;
  }
  firstBeat() {
    return this.track.firstBeat * this.sr;
  }
  beatF(p) {
    return (p - this.firstBeat()) / this.beatLen();
  }
  nearestBeat(p) {
    return this.firstBeat() + Math.round(this.beatF(p)) * this.beatLen();
  }
  floorBeat(p) {
    return this.firstBeat() + Math.floor(this.beatF(p) + 1e-6) * this.beatLen();
  }
  phase(p = this.pos()) {
    const f = this.beatF(p);
    return f - Math.floor(f);
  }
  q(p) {
    if (!this.quantize || !this.track) return p;
    const b = this.nearestBeat(p);
    return b < 0 ? b + this.beatLen() : b;
  }
  barBeat(p = this.pos()) {
    const b = Math.floor(this.beatF(p) + 1e-6);
    return { bar: Math.floor(b / 4) + 1, beat: (((b % 4) + 4) % 4) + 1 };
  }

  // ---------- Tempo ----------
  get range() {
    return TEMPO_RANGES[this.rangeIdx];
  }
  faderPct() {
    return this.tempoReset ? 0 : this.tempoSlider * this.range;
  }
  tempoPct() {
    if (this.synced) {
      const m = this.app.masterDeck();
      if (m && m !== this && this.track) return (m.effBpm() / this.bpm - 1) * 100;
    }
    return this.faderPct();
  }
  tempoRatio() {
    return Math.max(0, 1 + this.tempoPct() / 100);
  }
  effBpm() {
    return this.bpm * this.tempoRatio();
  }

  updateRate(force) {
    const props = {
      playing: this.playing,
      tempo: this.tempoRatio(),
      dir: this.reverse ? -1 : 1,
      bend: this.jog.bend + this.syncBend,
      mt: this.masterTempo,
      startTime: this.vinylStart * this.vinylStart * 3,
      brakeTime: this.vinylBrake * this.vinylBrake * 4,
    };
    const key = JSON.stringify(props);
    if (force || key !== this.lastRateKey) {
      this.lastRateKey = key;
      this.set(props);
    }
  }

  setTempoSlider(v) {
    if (this.synced && this.app.masterDeck() && this.app.masterDeck() !== this) {
      this.toast('SYNC aktiv – Tempo folgt dem Master');
      return;
    }
    this.tempoSlider = clamp(v, -1, 1);
    this.emit('tempo');
  }
  cycleRange() {
    this.rangeIdx = (this.rangeIdx + 1) % TEMPO_RANGES.length;
    this.emit('range');
  }
  toggleMasterTempo() {
    this.masterTempo = !this.masterTempo;
    this.emit(this.masterTempo ? 'mt-on' : 'mt-off');
  }
  toggleTempoReset() {
    this.tempoReset = !this.tempoReset;
    this.emit('tempo-reset');
  }

  // ---------- Laden ----------
  load(track, force) {
    if (this.playing && this.app.settings.loadLock && !force) {
      this.toast('LOAD LOCK: Deck spielt gerade');
      return false;
    }
    this.slipEnd(this.slipReason, false);
    this.track = track;
    this.playing = false;
    this.cuePreview = this.hotPreview = false;
    this.reverse = false;
    this.hotcues = track.cues.hot;
    this.memCues = track.cues.mem;
    this.calledMem = -1;
    this.loop = { start: 0, end: 0, active: false, beats: 0, pendingIn: false };
    this.adjust = null;
    this.cuePos = this.autoCue ? Math.round(track.autoCue * this.sr) : 0;
    const L = track.buffer.getChannelData(0).slice();
    const R = track.buffer.numberOfChannels > 1 ? track.buffer.getChannelData(1).slice() : L;
    this.post({ type: 'load', L, R, pos: this.cuePos }, R === L ? [L.buffer] : [L.buffer, R.buffer]);
    this.est = { pos: this.cuePos, vel: 0, t: this.ctx.currentTime, slip: this.cuePos };
    this.set({ loopOn: false });
    this.updateRate(true);
    this.emit('load');
    this.app.masterCheck();
    return true;
  }

  // ---------- PLAY / CUE ----------
  playPress() {
    if (!this.track) return;
    if (this.cuePreview || this.hotPreview) {
      this.playLatch = true;
      this.emit('play');
      return;
    }
    if (this.playing) {
      this.playing = false;
      this.emit('pause');
    } else {
      this.playing = true;
      this.onStart();
      this.emit('play');
    }
    this.updateRate();
    this.app.masterCheck();
  }

  onStart() {
    if (!this.app.masterDeck() || !this.app.master.playing) this.app.masterCheck(this);
    if (this.synced) this.alignPhase();
  }

  cueDown() {
    if (!this.track) return;
    this.cueHeld = true;
    if (this.playing && !this.cuePreview) {
      // Back Cue: zurück zum Cue-Punkt und Pause
      this.slipEnd(this.slipReason, false);
      this.hardStop();
      this.seek(this.cuePos);
      this.emit('back-cue');
      this.app.masterCheck();
      return;
    }
    const p = this.pos();
    if (Math.abs(p - this.cuePos) > this.sr * 0.03) {
      this.cuePos = this.q(p);
      this.seek(this.cuePos);
      this.calledMem = -1;
      this.emit('cue-set');
    } else {
      this.cuePreview = true;
      this.playLatch = false;
      this.playing = true;
      this.onStart();
      this.updateRate();
      this.emit('cue-preview');
    }
  }

  cueUp() {
    this.cueHeld = false;
    if (!this.cuePreview) return;
    this.cuePreview = false;
    if (this.playLatch) {
      this.emit('cue-continue');
    } else {
      this.hardStop();
      this.seek(this.cuePos);
    }
    this.playLatch = false;
    this.app.masterCheck();
  }

  // ---------- Hot Cues ----------
  hotDown(i) {
    if (!this.track) return;
    const h = this.hotcues[i];
    if (this.deleteHeld || this.app.shift) {
      if (h) {
        this.hotcues[i] = null;
        this.emit('hotcue-delete', { i });
      }
      return;
    }
    if (!h) {
      this.hotcues[i] = this.loop.active
        ? { pos: this.loop.start, end: this.loop.end, loop: true }
        : { pos: this.q(this.pos()) };
      this.emit('hotcue-set', { i, loop: this.loop.active });
      return;
    }
    this.heldHot = i;
    let target = h.pos;
    if (this.playing && this.quantize && !h.loop) {
      let d = this.phase() - this.phase(h.pos);
      d -= Math.floor(d);
      target = h.pos + d * this.beatLen();
    }
    if (h.loop) {
      this.loop = { start: h.pos, end: h.end, active: true, beats: (h.end - h.pos) / this.beatLen(), pendingIn: false };
      this.sendLoop();
    } else if (this.loop.active && (target < this.loop.start || target >= this.loop.end)) {
      this.loop.active = false;
      this.sendLoop();
    }
    if (this.playing) this.slipBegin('hot');
    this.seek(target);
    if (!this.playing) {
      this.hotPreview = true;
      this.playLatch = false;
      this.playing = true;
      this.onStart();
      this.updateRate();
    }
    this.emit('hotcue-call', { i });
  }

  hotUp(i) {
    if (this.heldHot !== i) return;
    this.heldHot = -1;
    if (this.hotPreview) {
      this.hotPreview = false;
      if (!this.playLatch) {
        this.hardStop();
        this.seek(this.hotcues[i] ? this.hotcues[i].pos : this.pos());
      }
      this.playLatch = false;
      this.app.masterCheck();
    }
    this.slipEnd('hot');
  }

  // ---------- Memory Cues ----------
  memory() {
    if (!this.track) return;
    const m = this.loop.active
      ? { pos: this.loop.start, end: this.loop.end, loop: true }
      : { pos: this.cuePos };
    if (this.memCues.some((x) => Math.abs(x.pos - m.pos) < this.sr * 0.02)) {
      this.toast('Memory Cue existiert schon');
      return;
    }
    this.memCues.push(m);
    this.memCues.sort((a, b) => a.pos - b.pos);
    this.emit('memory');
    this.toast(m.loop ? 'Memory Loop gespeichert' : 'Memory Cue gespeichert');
  }

  callCue(dir) {
    if (!this.track) return;
    if (this.loop.active) {
      this.loopResize(dir < 0 ? 0.5 : 2);
      return;
    }
    if (!this.memCues.length) {
      this.toast('Keine Memory Cues gespeichert');
      return;
    }
    const p = this.pos();
    let idx = -1;
    if (dir > 0) idx = this.memCues.findIndex((m) => m.pos > p + this.sr * 0.05);
    else {
      for (let k = this.memCues.length - 1; k >= 0; k--) {
        if (this.memCues[k].pos < p - this.sr * 0.05) {
          idx = k;
          break;
        }
      }
    }
    if (idx < 0) {
      this.toast(dir > 0 ? 'Kein weiterer Memory Cue' : 'Kein früherer Memory Cue');
      return;
    }
    const m = this.memCues[idx];
    this.calledMem = idx;
    this.slipEnd(this.slipReason, false);
    this.hardStop();
    this.cuePos = m.pos;
    if (m.loop) this.loop = { start: m.pos, end: m.end, active: false, beats: (m.end - m.pos) / this.beatLen(), pendingIn: false };
    this.seek(m.pos);
    this.emit('mem-call');
    this.app.masterCheck();
  }

  deleteDown() {
    this.deleteHeld = true;
    if (this.calledMem >= 0 && !this.playing && this.memCues[this.calledMem] &&
        Math.abs(this.pos() - this.memCues[this.calledMem].pos) < this.sr * 0.05) {
      this.memCues.splice(this.calledMem, 1);
      this.calledMem = -1;
      this.toast('Memory Cue gelöscht');
      this.emit('mem-delete');
    }
  }
  deleteUp() {
    this.deleteHeld = false;
  }

  // ---------- Loops ----------
  sendLoop() {
    this.set({ loopOn: this.loop.active, loopStart: this.loop.start, loopEnd: this.loop.end });
  }

  loopIn() {
    if (!this.track) return;
    if (this.loop.active) {
      this.adjust = this.adjust === 'in' ? null : 'in';
      this.adjustUntil = performance.now() + 10000;
      this.emit('loop-adjust', { which: 'in' });
      return;
    }
    const p = this.q(this.pos());
    this.loop.start = p;
    this.loop.pendingIn = true;
    this.cuePos = p; // Real-Time Cue
    this.emit('loop-in');
  }

  loopOut() {
    if (!this.track) return;
    if (this.loop.active) {
      this.adjust = this.adjust === 'out' ? null : 'out';
      this.adjustUntil = performance.now() + 10000;
      this.emit('loop-adjust', { which: 'out' });
      return;
    }
    const start = this.loop.pendingIn ? this.loop.start : this.cuePos;
    const end = this.q(this.pos());
    if (end <= start + this.sr * 0.02) {
      this.toast('Loop Out muss hinter Loop In liegen');
      return;
    }
    this.loop = { start, end, active: true, beats: (end - start) / this.beatLen(), pendingIn: false };
    this.sendLoop();
    this.slipBegin('loop');
    this.emit('loop-out');
  }

  reloopExit() {
    if (!this.track) return;
    if (this.loop.active) {
      this.loop.active = false;
      this.adjust = null;
      this.sendLoop();
      this.slipEnd('loop');
      this.emit('loop-exit');
    } else if (this.loop.end > this.loop.start) {
      this.loop.active = true;
      this.sendLoop();
      this.seek(this.loop.start);
      this.slipBegin('loop');
      this.emit('reloop');
    } else {
      this.toast('Kein Loop gespeichert');
    }
  }

  beatLoop() {
    if (!this.track) return;
    let beats = 4;
    if (this.loop.active && Math.abs(this.loop.beats - 4) < 0.01) beats = 8;
    const p = this.pos();
    const start = this.loop.active ? this.loop.start : (this.quantize ? this.floorBeat(p) : p);
    const end = start + beats * this.beatLen();
    this.loop = { start, end, active: true, beats, pendingIn: false };
    if (p >= end) this.seek(start);
    this.sendLoop();
    this.slipBegin('loop');
    this.emit('beatloop', { beats });
  }

  loopResize(f) {
    const L = this.loop;
    const len = (L.end - L.start) * f;
    if (len < this.sr * 0.02 || len > this.len) return;
    L.end = L.start + len;
    L.beats *= f;
    const p = this.pos();
    if (p >= L.end) this.seek(L.start + ((p - L.start) % len));
    this.sendLoop();
    this.emit(f < 1 ? 'loop-halve' : 'loop-double');
  }

  // ---------- Beat Jump / Suche ----------
  beatJump(dir) {
    if (!this.track) return;
    const d = dir * this.beatJumpSize * this.beatLen();
    if (this.loop.active) {
      this.loop.start += d;
      this.loop.end += d;
      if (this.loop.start < 0) {
        this.loop.end -= this.loop.start;
        this.loop.start = 0;
      }
      this.sendLoop();
      this.emit('loop-move');
    }
    this.seek(this.pos() + d);
    this.emit('beatjump', { dir });
  }

  searchStart(dir) {
    if (!this.track) return;
    this.searchStop();
    const step = () => this.seek(this.pos() + dir * 0.2 * this.sr);
    step();
    this.searchTimer = setInterval(step, 50);
    this.emit('search');
  }
  searchStop() {
    clearInterval(this.searchTimer);
    this.searchTimer = null;
  }

  trackSearch(dir) {
    if (!this.track) return;
    if (dir < 0 && this.posSec() > 1.5) {
      this.seek(0);
      this.emit('track-search');
      return;
    }
    const list = this.app.library.list(this.track.source);
    const i = list.indexOf(this.track) + dir;
    if (i < 0 || i >= list.length) {
      this.toast(dir > 0 ? 'Letzter Track der Liste' : 'Erster Track der Liste');
      return;
    }
    const wasPlaying = this.playing;
    this.load(list[i], true);
    if (wasPlaying) this.playPress();
    this.emit('track-search');
  }

  needle(frac) {
    if (!this.track) return;
    if (this.playing && this.app.settings.needleLock) {
      this.toast('NEEDLE LOCK: nur in Pause (MENU)');
      return;
    }
    this.seek(frac * this.len);
    this.emit('needle');
  }

  // ---------- Slip / Reverse / Toggles ----------
  slipBegin(reason) {
    if (!this.slip || this.slipReason || !this.playing) return;
    this.slipReason = reason;
    this.post({ type: 'slip', on: true });
  }
  slipEnd(reason, ret = true) {
    if (!this.slipReason || (reason && this.slipReason !== reason)) return;
    this.slipReason = null;
    this.post({ type: 'slip', on: false, ret: ret && this.slip });
    if (ret && this.slip) {
      this.est = { ...this.est, pos: this.est.slip, t: this.est.t };
      this.emit('slip-return');
    }
  }
  toggleSlip() {
    this.slip = !this.slip;
    if (!this.slip) this.slipEnd(this.slipReason, false);
    this.emit(this.slip ? 'slip-on' : 'slip-off');
  }
  toggleReverse() {
    if (!this.track) return;
    this.reverse = !this.reverse;
    if (this.reverse) this.slipBegin('rev');
    else this.slipEnd('rev');
    this.emit(this.reverse ? 'reverse-on' : 'reverse-off');
  }
  toggleQuantize() {
    this.quantize = !this.quantize;
    this.emit('quantize');
  }
  toggleJogMode() {
    this.jogMode = this.jogMode === 'vinyl' ? 'cdj' : 'vinyl';
    this.emit('jogmode');
  }
  toggleTimeMode() {
    this.timeMode = this.timeMode === 'remain' ? 'elapsed' : 'remain';
    this.emit('timemode');
  }
  toggleAutoCue() {
    this.autoCue = !this.autoCue;
    this.toast('AUTO CUE ' + (this.autoCue ? 'AN' : 'AUS'));
    this.emit('autocue');
  }

  // ---------- Sync / Master ----------
  syncPress() {
    if (!this.track) return;
    if (this.synced) {
      const pct = this.tempoPct();
      this.synced = false;
      this.tempoReset = false;
      this.tempoSlider = clamp(pct / this.range, -1, 1);
      this.emit('sync-off');
      return;
    }
    let m = this.app.masterDeck();
    if (!m || m === this) {
      const other = this.app.otherDeck(this);
      if (!other.track) {
        this.toast('Kein anderer Track als Master');
        return;
      }
      this.app.setMaster(other);
      m = other;
    }
    this.synced = true;
    if (this.playing) this.alignPhase();
    this.emit('sync-on');
  }

  masterPress() {
    if (!this.track) return;
    this.app.setMaster(this);
    this.emit('master');
  }

  alignPhase() {
    const m = this.app.masterDeck();
    if (!m || m === this || !m.playing || !this.track) return;
    const d = wrapHalf(m.phase() - this.phase());
    this.seek(this.pos() + d * this.beatLen());
  }

  // ---------- Jog ----------
  jogStart(area) {
    if (!this.track) return;
    if (this.adjust) {
      this.jog.mode = 'adjust';
      this.adjustUntil = performance.now() + 10000;
      return;
    }
    const scratch = !this.playing || (this.jogMode === 'vinyl' && area === 'top');
    this.jog.mode = scratch ? 'scratch' : 'bend';
    this.jog.lastMove = performance.now();
    if (scratch) {
      this.jog.held = true;
      this.set({ touch: true, scratchVel: 0 });
      if (this.playing) this.slipBegin('jog');
      this.emit('jog-touch');
    }
  }

  jogMove(dAngle, dt) {
    if (!this.track || !this.jog.mode) return;
    const rot = dAngle / (2 * Math.PI);
    const rps = rot / Math.max(dt, 0.004);
    this.jog.lastMove = performance.now();
    if (this.jog.mode === 'adjust') {
      const d = rot * 0.25 * this.sr;
      const L = this.loop;
      if (this.adjust === 'in') L.start = clamp(L.start + d, 0, L.end - this.sr * 0.02);
      else L.end = clamp(L.end + d, L.start + this.sr * 0.02, this.len - 2);
      L.beats = (L.end - L.start) / this.beatLen();
      this.adjustUntil = performance.now() + 10000;
      this.sendLoop();
      this.emit('loop-adjusted');
    } else if (this.jog.mode === 'scratch') {
      const v = rps * 1.8 * this.jogSens;
      this.jog.held = false;
      this.set({ scratchVel: v });
      if (Math.abs(v) > 0.3) this.emit(this.playing ? 'scratch' : 'jog-search');
    } else {
      this.jog.bend = clamp(rps * 0.12 * this.jogSens, -0.25, 0.25);
      if (Math.abs(this.jog.bend) > 0.005) this.emit('bend', { dir: Math.sign(this.jog.bend) });
    }
  }

  jogEnd() {
    if (this.jog.mode === 'scratch') {
      this.set({ touch: false, scratchVel: 0 });
      this.slipEnd('jog');
    }
    this.jog.mode = null;
    this.jog.bend = 0;
  }

  jogWheel(steps) {
    if (!this.track) return;
    if (this.playing) {
      this.jog.bend = clamp(steps * 0.04, -0.1, 0.1);
      this.jog.mode = this.jog.mode || 'nudge';
      this.jog.lastMove = performance.now();
      this.emit('bend', { dir: Math.sign(steps) });
    } else {
      this.seek(this.pos() + steps * (this.sr / 75));
      this.emit('jog-search');
    }
  }

  // ---------- pro Frame ----------
  tick(now) {
    if (!this.track) return;
    const j = this.jog;
    if (j.mode === 'scratch' && !j.held && now - j.lastMove > 45) {
      j.held = true;
      this.set({ scratchVel: 0 });
    }
    if ((j.mode === 'bend' || j.mode === 'nudge') && now - j.lastMove > 60) {
      j.bend *= 0.8;
      if (Math.abs(j.bend) < 0.002) {
        j.bend = 0;
        if (j.mode === 'nudge') j.mode = null;
      }
    }
    if (this.adjust && now > this.adjustUntil) this.adjust = null;

    // Phasen-Lock bei SYNC
    this.syncBend = 0;
    const m = this.app.masterDeck();
    if (this.synced && this.playing && !this.reverse && !j.mode && m && m !== this && m.playing) {
      const d = wrapHalf(m.phase() - this.phase());
      this.syncBend = clamp(d * 0.6, -0.05, 0.05);
    }
    this.updateRate();
  }
}
