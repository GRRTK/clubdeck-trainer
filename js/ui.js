/*
 * Oberfläche: Deck-Layout, Knöpfe, Jog Wheel, Mixer, Tastatur.
 */

// ---------- Hilfsfunktionen ----------
function bindPress(el, down, up) {
  el.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    el.classList.add('pressed');
    down && down(e);
  });
  const release = (e) => {
    if (!el.classList.contains('pressed')) return;
    el.classList.remove('pressed');
    up && up(e);
  };
  el.addEventListener('pointerup', release);
  el.addEventListener('pointercancel', release);
  el.addEventListener('lostpointercapture', release);
}

class Knob {
  constructor(el, { min = -1, max = 1, value = 0, def = value, onChange }) {
    Object.assign(this, { el, min, max, def, onChange });
    this.value = value;
    el._knob = this;
    this.ind = document.createElement('div');
    this.ind.className = 'knob-ind';
    el.appendChild(this.ind);
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      this.drag = { y: e.clientY, v: this.value };
    });
    el.addEventListener('pointermove', (e) => {
      if (!this.drag) return;
      const dv = ((this.drag.y - e.clientY) / 150) * (this.max - this.min);
      this.set(this.drag.v + dv, true);
    });
    el.addEventListener('pointerup', () => (this.drag = null));
    el.addEventListener('dblclick', () => this.set(this.def, true));
    el.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.set(this.value - Math.sign(e.deltaY) * 0.03 * (this.max - this.min), true);
    }, { passive: false });
    this.set(value, false);
  }
  set(v, notify) {
    this.value = clamp(v, this.min, this.max);
    const f = (this.value - this.min) / (this.max - this.min);
    this.ind.style.transform = `rotate(${-135 + f * 270}deg)`;
    if (notify && this.onChange) this.onChange(this.value);
  }
}

// ---------- Deck-Template ----------
function deckTemplate(i) {
  const hot = HOTCUE_NAMES.map((n, k) =>
    `<button class="pad" data-ctl="hotcue" data-i="${k}" style="--c:${HOTCUE_COLORS[k]}"><span>${n}</span></button>`).join('');
  return `
  <div class="deck-head"><span class="deck-no">${i + 1}</span><span class="deck-label">PLAYER ${i + 1}</span></div>
  <div class="deck-top">
    <div class="side side-l">
      <button class="btn s" data-ctl="source">SOURCE</button>
      <button class="btn s" data-ctl="browse">BROWSE</button>
      <button class="btn s" data-ctl="taglist">TAG LIST</button>
      <button class="btn s" data-ctl="search">SEARCH</button>
      <button class="btn s" data-ctl="menu">MENU</button>
    </div>
    <div class="screen" data-ctl="display">
      <canvas></canvas>
      <div class="browse hidden"></div>
      <div class="drop-hint">Datei loslassen zum Laden</div>
    </div>
    <div class="side side-r">
      <div class="rotary" data-ctl="rotary"><div class="rotary-cap">PUSH</div></div>
      <button class="btn s" data-ctl="back">BACK</button>
      <button class="btn s" data-ctl="tag">TAG TRACK<br>/REMOVE</button>
      <button class="btn s" data-ctl="timemode">TIME MODE<br>/AUTO CUE</button>
    </div>
  </div>
  <div class="pads">${hot}</div>
  <div class="deck-body">
    <div class="col-l">
      <div class="row">
        <button class="btn loop" data-ctl="loopin">LOOP IN<br><small>/CUE</small></button>
        <button class="btn loop" data-ctl="loopout">LOOP OUT</button>
        <button class="btn loop" data-ctl="reloop">RELOOP<br><small>/EXIT</small></button>
        <button class="btn loop" data-ctl="beatloop">4/8<br><small>BEAT</small></button>
      </div>
      <div class="row">
        <button class="btn" data-ctl="call" data-dir="-1">◀ CALL</button>
        <button class="btn" data-ctl="call" data-dir="1">CALL ▶</button>
        <button class="btn" data-ctl="delete">DELETE</button>
        <button class="btn" data-ctl="memory">MEMORY</button>
      </div>
      <div class="row">
        <button class="btn" data-ctl="beatjump" data-dir="-1">◀ BEAT<br><small>JUMP</small></button>
        <button class="btn" data-ctl="beatjump" data-dir="1">BEAT ▶<br><small>JUMP</small></button>
        <button class="btn" data-ctl="scan" data-dir="-1">◀◀</button>
        <button class="btn" data-ctl="scan" data-dir="1">▶▶</button>
      </div>
      <div class="row">
        <button class="btn" data-ctl="track" data-dir="-1">⏮</button>
        <button class="btn" data-ctl="track" data-dir="1">⏭</button>
        <button class="btn led" data-ctl="slip">SLIP</button>
        <button class="btn led" data-ctl="quantize">QUANTIZE</button>
      </div>
      <div class="row">
        <button class="btn led wide" data-ctl="reverse">DIRECTION <b>REV</b></button>
        <button class="btn led" data-ctl="jogmode">VINYL</button>
      </div>
      <div class="transport">
        <button class="big cue" data-ctl="cue"><span class="ring"></span>CUE</button>
        <button class="big play" data-ctl="play"><span class="ring"></span>▶/❚❚</button>
      </div>
    </div>
    <div class="col-jog">
      <div class="jog" data-ctl="jog">
        <div class="jog-ring"></div>
        <div class="jog-platter"><div class="jog-mark"></div><div class="jog-cue"></div></div>
        <div class="jog-center"><div class="jc-time"></div><div class="jc-mode"></div></div>
      </div>
      <div class="knobs">
        <div class="kn"><div class="knob" data-ctl="vinylstart" data-k="start"></div><label>RELEASE<br>/START</label></div>
        <div class="kn"><div class="knob" data-ctl="vinylbrake" data-k="brake"></div><label>TOUCH<br>/BRAKE</label></div>
        <div class="kn"><div class="knob" data-ctl="jogadj" data-k="jogadj"></div><label>JOG<br>ADJUST</label></div>
      </div>
    </div>
    <div class="col-t">
      <button class="btn led" data-ctl="master">MASTER</button>
      <button class="btn led" data-ctl="sync">BEAT<br>SYNC</button>
      <button class="btn led" data-ctl="keysync">KEY<br>SYNC</button>
      <button class="btn" data-ctl="range">TEMPO<br><span class="range-v">±10</span></button>
      <button class="btn led" data-ctl="mt">MASTER<br>TEMPO</button>
      <div class="tempo-wrap" data-ctl="tempo">
        <span class="tm">−</span>
        <input type="range" class="tempo" min="-1" max="1" step="0.0005" value="0">
        <span class="tp">+</span>
      </div>
      <div class="tempo-val">0.00%</div>
      <button class="btn led" data-ctl="temporeset">TEMPO<br>RESET</button>
    </div>
  </div>`;
}

// ---------- Deck-UI ----------
class DeckUI {
  constructor(app, deck, root) {
    this.app = app;
    this.deck = deck;
    this.root = root;
    root.innerHTML = deckTemplate(deck.index);
    this.display = new DeckDisplay(deck, root.querySelector('.screen'));
    this.$ = (sel) => root.querySelector(sel);
    this.$$ = (sel) => [...root.querySelectorAll(sel)];
    this.bind();
  }

  ctl(name) {
    return this.$$(`[data-ctl="${name}"]`);
  }

  bind() {
    const d = this.deck;
    const disp = this.display;
    const press = (name, down, up) => this.ctl(name).forEach((el) => bindPress(el, () => down(el), up ? () => up(el) : null));

    press('play', () => d.playPress());
    press('cue', () => d.cueDown(), () => d.cueUp());
    press('hotcue', (el) => d.hotDown(+el.dataset.i), (el) => d.hotUp(+el.dataset.i));
    press('loopin', () => d.loopIn());
    press('loopout', () => d.loopOut());
    press('reloop', () => d.reloopExit());
    press('beatloop', () => d.beatLoop());
    press('call', (el) => d.callCue(+el.dataset.dir));
    press('delete', () => d.deleteDown(), () => d.deleteUp());
    press('memory', () => d.memory());
    press('beatjump', (el) => d.beatJump(+el.dataset.dir));
    press('scan', (el) => d.searchStart(+el.dataset.dir), () => d.searchStop());
    press('track', (el) => d.trackSearch(+el.dataset.dir));
    press('slip', () => d.toggleSlip());
    press('quantize', () => d.toggleQuantize());
    press('reverse', () => d.toggleReverse());
    press('jogmode', () => d.toggleJogMode());
    press('master', () => d.masterPress());
    press('sync', () => d.syncPress());
    press('keysync', () => d.toast('KEY SYNC wird im Trainer nur erklärt'));
    press('range', () => d.cycleRange());
    press('mt', () => d.toggleMasterTempo());
    press('temporeset', () => d.toggleTempoReset());

    let tmTimer = null;
    let tmLong = false;
    press('timemode', () => {
      tmLong = false;
      tmTimer = setTimeout(() => {
        tmLong = true;
        d.toggleAutoCue();
      }, 900);
    }, () => {
      clearTimeout(tmTimer);
      if (!tmLong) d.toggleTimeMode();
    });

    // Browse-Bereich
    press('browse', () => (disp.browse.open && disp.browse.mode === 'list' ? disp.closeBrowse() : disp.openBrowse('list')));
    press('taglist', () => (disp.browse.open && disp.browse.mode === 'tag' ? disp.closeBrowse() : disp.openBrowse('tag')));
    press('search', () => (disp.browse.open && disp.browse.mode === 'search' ? disp.closeBrowse() : disp.openBrowse('search')));
    press('source', () => (disp.browse.open && disp.browse.mode === 'source' ? disp.closeBrowse() : disp.openBrowse('source')));
    press('menu', () => (disp.browse.open && disp.browse.mode === 'menu' ? disp.closeBrowse() : disp.openBrowse('menu')));
    press('back', () => disp.back());
    press('tag', () => {
      const t = disp.selectedTrack();
      if (!t) return;
      t.tagged = !t.tagged;
      d.toast(t.tagged ? 'Getaggt: ' + t.title : 'Tag entfernt');
      d.emit('tag', { tagged: t.tagged });
      disp.renderBrowse();
    });
    const rot = this.$('.rotary');
    bindPress(rot, () => disp.push());
    rot.addEventListener('wheel', (e) => {
      e.preventDefault();
      if (!disp.browse.open) disp.openBrowse('list');
      else disp.rotate(Math.sign(e.deltaY));
      this.rotAngle = (this.rotAngle || 0) + Math.sign(e.deltaY) * 15;
      rot.querySelector('.rotary-cap').style.transform = `rotate(${this.rotAngle}deg)`;
    }, { passive: false });

    // Tempo-Fader
    const tempo = this.$('.tempo');
    this.tempoInput = tempo;
    tempo.addEventListener('input', () => d.setTempoSlider(+tempo.value));
    tempo.addEventListener('dblclick', () => {
      d.setTempoSlider(0);
      tempo.value = 0;
    });

    // Knöpfe
    new Knob(this.$('[data-k="start"]'), { min: 0, max: 1, value: 0, onChange: (v) => (d.vinylStart = v) });
    new Knob(this.$('[data-k="brake"]'), { min: 0, max: 1, value: 0, onChange: (v) => (d.vinylBrake = v) });
    new Knob(this.$('[data-k="jogadj"]'), { min: 0.4, max: 2, value: 1, def: 1, onChange: (v) => (d.jogSens = v) });

    this.bindJog();

    // Drag & Drop
    // dragenter/dragleave feuern bei jedem Kind-Element. Daher nur zurücksetzen,
    // wenn der Zeiger das Deck wirklich verlässt.
    const screen = this.$('.screen');
    const isFileDrag = (e) => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
    this.root.addEventListener('dragover', (e) => {
      if (!isFileDrag(e)) return;
      e.preventDefault();
      e.stopPropagation();
      e.dataTransfer.dropEffect = 'copy';
      screen.classList.add('drop');
    });
    this.root.addEventListener('dragleave', (e) => {
      if (!e.relatedTarget || !this.root.contains(e.relatedTarget)) screen.classList.remove('drop');
    });
    this.root.addEventListener('drop', async (e) => {
      if (!isFileDrag(e)) return;
      e.preventDefault();
      e.stopPropagation();
      screen.classList.remove('drop');
      const added = await this.app.addFiles(e.dataTransfer.files);
      if (!added.length) return;
      if (!d.load(added[0])) d.toast('Deck spielt – Track liegt jetzt unter USB');
    });
  }

  bindJog() {
    const d = this.deck;
    const jog = this.$('.jog');
    let last = null;
    const angleOf = (e) => {
      const r = jog.getBoundingClientRect();
      return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2));
    };
    jog.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      jog.setPointerCapture(e.pointerId);
      const r = jog.getBoundingClientRect();
      const dist = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
      const area = dist < r.width * 0.39 ? 'top' : 'ring';
      jog.classList.add(area === 'top' ? 'touch-top' : 'touch-ring');
      d.jogStart(area);
      last = { a: angleOf(e), t: performance.now() };
    });
    jog.addEventListener('pointermove', (e) => {
      if (!last) return;
      const a = angleOf(e);
      const t = performance.now();
      let da = a - last.a;
      if (da > Math.PI) da -= 2 * Math.PI;
      if (da < -Math.PI) da += 2 * Math.PI;
      d.jogMove(da, (t - last.t) / 1000);
      last = { a, t };
    });
    const end = () => {
      if (!last) return;
      last = null;
      jog.classList.remove('touch-top', 'touch-ring');
      d.jogEnd();
    };
    jog.addEventListener('pointerup', end);
    jog.addEventListener('pointercancel', end);
    jog.addEventListener('wheel', (e) => {
      e.preventDefault();
      d.jogWheel(Math.sign(e.deltaY));
    }, { passive: false });
  }

  setLed(name, on, blink) {
    this.ctl(name).forEach((el) => {
      el.classList.toggle('on', !!on);
      el.classList.toggle('blink', !!blink);
    });
  }

  update(now) {
    const d = this.deck;
    const has = !!d.track;
    const p = d.pos();
    const atCue = has && Math.abs(p - d.cuePos) < d.sr * 0.03;
    this.setLed('play', d.playing, has && !d.playing);
    this.setLed('cue', has && (d.playing || atCue), has && !d.playing && !atCue);
    this.setLed('loopin', d.loop.active, d.adjust === 'in');
    this.setLed('loopout', d.loop.active, d.adjust === 'out');
    this.setLed('reloop', d.loop.active || d.loop.end > d.loop.start, false);
    this.setLed('beatloop', d.loop.active && [4, 8].some((b) => Math.abs(d.loop.beats - b) < 0.01));
    this.setLed('slip', d.slip, !!d.slipReason);
    this.setLed('quantize', d.quantize);
    this.setLed('reverse', d.reverse);
    this.setLed('jogmode', d.jogMode === 'vinyl');
    this.setLed('master', this.app.masterDeck() === d);
    this.setLed('sync', d.synced);
    this.setLed('mt', d.masterTempo);
    this.setLed('temporeset', d.tempoReset);
    this.setLed('call', has && d.memCues.length > 0);
    this.ctl('jogmode')[0].textContent = d.jogMode === 'vinyl' ? 'VINYL' : 'CDJ';
    this.ctl('hotcue').forEach((el, i) => {
      el.classList.toggle('set', !!d.hotcues[i]);
      el.classList.toggle('loopcue', !!(d.hotcues[i] && d.hotcues[i].loop));
    });
    this.$('.range-v').textContent = d.range === 100 ? 'WIDE' : '±' + d.range;

    const ti = this.tempoInput;
    if (document.activeElement !== ti) ti.value = d.tempoSlider;
    ti.classList.toggle('locked', d.synced && this.app.masterDeck() !== d);
    const pct = d.tempoPct();
    this.$('.tempo-val').textContent = `${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%`;

    // Jog-Animation: eine Umdrehung = 1,8 s (33⅓ U/min)
    const sec = p / d.sr;
    const ang = (sec / 1.8) * 360;
    this.$('.jog-platter').style.transform = `rotate(${ang}deg)`;
    const cueAng = has ? ((d.cuePos / d.sr - sec) / 1.8) * 360 : 0;
    this.$('.jog-cue').style.transform = `rotate(${cueAng}deg)`;
    this.$('.jog-cue').style.display = has && Math.abs(d.cuePos / d.sr - sec) < 1.8 ? 'block' : 'none';
    this.$('.jc-time').textContent = has ? (d.timeMode === 'remain' ? '-' + fmtTime(d.track.duration - sec, true) : fmtTime(sec, true)) : '--:--';
    this.$('.jc-mode').textContent = d.jogMode === 'vinyl' ? 'VINYL' : 'CDJ';
    this.$('.jog').classList.toggle('vinyl', d.jogMode === 'vinyl');

    this.display.render(now);
  }
}

// ---------- Mixer ----------
function buildMixer(app, root) {
  const ch = (i) => `
    <div class="mix-ch" data-ch="${i}">
      <div class="mix-title">CH ${i + 1}</div>
      <div class="kn"><div class="knob" data-ctl="trim" data-m="trim"></div><label>TRIM</label></div>
      <div class="kn"><div class="knob" data-ctl="eq-hi" data-m="hi"></div><label>HI</label></div>
      <div class="kn"><div class="knob" data-ctl="eq-mid" data-m="mid"></div><label>MID</label></div>
      <div class="kn"><div class="knob" data-ctl="eq-low" data-m="low"></div><label>LOW</label></div>
      <div class="kn"><div class="knob color" data-ctl="color" data-m="color"></div><label>COLOR</label></div>
      <div class="fader-row">
        <div class="meter"><div class="meter-fill"></div></div>
        <input type="range" class="chfader" data-ctl="chfader" min="0" max="1" step="0.001" value="0.8">
      </div>
    </div>`;
  root.innerHTML = `
    <div class="mix-head">MIXER</div>
    <div class="mix-chs">${ch(0)}${ch(1)}</div>
    <div class="mix-master">
      <div class="kn"><div class="knob" data-ctl="mastervol" data-m="master"></div><label>MASTER</label></div>
      <div class="meter master-meter"><div class="meter-fill"></div></div>
    </div>
    <div class="xf-wrap" data-ctl="xfader">
      <span>1</span><input type="range" class="xfader" min="-1" max="1" step="0.001" value="0"><span>2</span>
    </div>`;
  const e = app.engine;
  root.querySelectorAll('.mix-ch').forEach((el) => {
    const i = +el.dataset.ch;
    new Knob(el.querySelector('[data-m="trim"]'), { value: 0, onChange: (v) => e.setTrim(i, v) });
    ['hi', 'mid', 'low'].forEach((b) => new Knob(el.querySelector(`[data-m="${b}"]`), { value: 0, onChange: (v) => e.setEq(i, b, v) }));
    new Knob(el.querySelector('[data-m="color"]'), { value: 0, onChange: (v) => e.setFilter(i, v) });
    const f = el.querySelector('.chfader');
    f.addEventListener('input', () => e.setFader(i, +f.value));
    e.setFader(i, +f.value);
  });
  new Knob(root.querySelector('[data-m="master"]'), { min: 0, max: 1, value: 0.8, def: 0.8, onChange: (v) => e.setMaster(v) });
  const xf = root.querySelector('.xfader');
  xf.addEventListener('input', () => e.setCrossfader(+xf.value));
  xf.addEventListener('dblclick', () => {
    xf.value = 0;
    e.setCrossfader(0);
  });

  const meters = [...root.querySelectorAll('.mix-ch .meter-fill')];
  const mm = root.querySelector('.master-meter .meter-fill');
  return function updateMixer() {
    meters.forEach((m, i) => setMeter(m, e.level(i)));
    setMeter(mm, e.level('master'));
  };
}

function setMeter(el, rms) {
  const db = 20 * Math.log10(rms + 1e-6);
  const f = clamp((db + 48) / 48, 0, 1);
  el.style.height = (f * 100).toFixed(1) + '%';
  el.classList.toggle('hot', db > -4);
}

// ---------- Tastatur ----------
const KEYMAP = [
  // Deck 1
  ['KeyQ', 0, 'play'], ['KeyA', 0, 'cue'], ['KeyW', 0, 'loopin'], ['KeyE', 0, 'loopout'], ['KeyR', 0, 'reloop'],
  ['KeyS', 0, 'beatloop'], ['KeyZ', 0, 'jump-'], ['KeyX', 0, 'jump+'], ['KeyF', 0, 'sync'],
  ['Digit1', 0, 'hot0'], ['Digit2', 0, 'hot1'], ['Digit3', 0, 'hot2'], ['Digit4', 0, 'hot3'],
  // Deck 2
  ['KeyP', 1, 'play'], ['KeyL', 1, 'cue'], ['KeyU', 1, 'loopin'], ['KeyI', 1, 'loopout'], ['KeyO', 1, 'reloop'],
  ['KeyK', 1, 'beatloop'], ['Comma', 1, 'jump-'], ['Period', 1, 'jump+'], ['KeyJ', 1, 'sync'],
  ['Digit7', 1, 'hot0'], ['Digit8', 1, 'hot1'], ['Digit9', 1, 'hot2'], ['Digit0', 1, 'hot3'],
];

function bindKeyboard(app) {
  const down = new Set();
  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' && e.target.type !== 'range') return;
    if (e.key === 'Shift') app.shift = true;
    if (e.repeat) return;
    const m = KEYMAP.find((k) => k[0] === e.code);
    if (!m) return;
    e.preventDefault();
    down.add(e.code);
    const d = app.decks[m[1]];
    const a = m[2];
    if (a === 'play') d.playPress();
    else if (a === 'cue') d.cueDown();
    else if (a === 'loopin') d.loopIn();
    else if (a === 'loopout') d.loopOut();
    else if (a === 'reloop') d.reloopExit();
    else if (a === 'beatloop') d.beatLoop();
    else if (a === 'jump-') d.beatJump(-1);
    else if (a === 'jump+') d.beatJump(1);
    else if (a === 'sync') d.syncPress();
    else if (a.startsWith('hot')) d.hotDown(+a.slice(3));
  });
  window.addEventListener('keyup', (e) => {
    if (e.key === 'Shift') app.shift = false;
    const m = KEYMAP.find((k) => k[0] === e.code);
    if (!m || !down.has(e.code)) return;
    down.delete(e.code);
    const d = app.decks[m[1]];
    if (m[2] === 'cue') d.cueUp();
    else if (m[2].startsWith('hot')) d.hotUp(+m[2].slice(3));
  });
  window.addEventListener('blur', () => (app.shift = false));
}
