/*
 * Einstieg: Audio starten, Demo-Tracks erzeugen, Oberfläche aufbauen, Render-Schleife.
 */
class Bus {
  constructor() {
    this.fns = [];
  }
  on(fn) {
    this.fns.push(fn);
  }
  emit(e) {
    this.fns.forEach((fn) => fn(e));
  }
}

const app = {
  engine: new AudioEngine(),
  library: null,
  decks: [],
  uis: [],
  master: null,
  bus: new Bus(),
  settings: { needleLock: true, loadLock: true },
  shift: false,

  masterDeck() {
    return this.master && this.master.track ? this.master : null;
  },

  setMaster(d) {
    if (this.master === d) return;
    // Hatte das neue Master-Deck SYNC, behält es sein aktuelles Tempo
    if (d.synced) {
      const pct = d.tempoPct();
      d.tempoReset = false;
      d.tempoSlider = clamp(pct / d.range, -1, 1);
    }
    // Das alte Master-Deck behält sein Tempo, wenn es jetzt synct
    this.master = d;
  },

  // Master automatisch vergeben, wenn keiner da ist oder der Master steht
  masterCheck(candidate) {
    const m = this.masterDeck();
    if (!m) {
      const c = candidate || this.decks.find((d) => d.playing && d.track) || this.decks.find((d) => d.track);
      if (c) this.master = c;
      return;
    }
    if (candidate && candidate !== m && !m.playing && candidate.playing) this.setMaster(candidate);
  },

  otherDeck(d) {
    return this.decks[1 - d.index];
  },

  async addFiles(files) {
    const status = document.querySelector('.status');
    const added = await this.library.addFiles([...files], (name) => (status.textContent = 'Analysiere ' + name + ' …'));
    status.textContent = added.length ? `${added.length} Datei(en) auf USB` : 'Keine lesbaren Audiodateien';
    setTimeout(() => (status.textContent = ''), 3000);
    this.uis.forEach((u) => u.display.browse.open && u.display.renderBrowse());
    return added;
  },
};

async function boot() {
  const startBtn = document.querySelector('.start-btn');
  const startMsg = document.querySelector('.start-msg');
  startBtn.disabled = true;
  startMsg.textContent = 'Starte Audio …';
  try {
    await app.engine.init();
  } catch (e) {
    startMsg.textContent = 'Audio konnte nicht gestartet werden: ' + e.message + '. Bitte einen aktuellen Chrome, Edge oder Firefox verwenden.';
    startBtn.disabled = false;
    return;
  }
  app.library = new Library(app.engine);
  startMsg.textContent = 'Erzeuge Demo-Tracks …';
  await tick();
  await app.library.addDemos((t) => (startMsg.textContent = 'Analysiere ' + t + ' …'));

  app.decks = [new Deck(app, 0), new Deck(app, 1)];
  const deckEls = document.querySelectorAll('.deck');
  app.uis = app.decks.map((d, i) => new DeckUI(app, d, deckEls[i]));
  const updateMixer = buildMixer(app, document.querySelector('.mixer'));
  bindKeyboard(app);
  app.lessons = new LessonRunner(app, document.querySelector('.lessons'));
  app.library.onChange(() => app.uis.forEach((u) => u.display.browse.open && u.display.renderBrowse()));

  bindHelp();
  bindTopbar();

  document.querySelector('.start').classList.add('hidden');
  app.uis.forEach((u) => u.display.resize());

  let last = performance.now();
  const loop = (now) => {
    const dt = (now - last) / 1000;
    last = now;
    app.decks.forEach((d) => d.tick(now));
    app.uis.forEach((u) => u.update(now));
    updateMixer();
    app.lessons.tick(dt);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

function bindHelp() {
  const bar = document.querySelector('.helpbar');
  const def = bar.innerHTML;
  document.addEventListener('pointerover', (e) => {
    const el = e.target.closest('[data-ctl]');
    if (!el) return;
    const h = HELP[el.dataset.ctl];
    if (!h) return;
    bar.innerHTML = `<b>${h.t}</b><span>${h.d}</span>${h.club ? `<span class="club">Club-Tipp: ${h.club}</span>` : ''}`;
  });
  document.addEventListener('pointerout', (e) => {
    if (!e.relatedTarget || !e.relatedTarget.closest || !e.relatedTarget.closest('[data-ctl]')) {
      if (!document.querySelector('.pressed')) bar.innerHTML = def;
    }
  });
}

// Dateien, die neben ein Deck fallen, nicht vom Browser öffnen lassen,
// sondern in die USB-Quelle aufnehmen.
function bindGlobalDrop() {
  const isFileDrag = (e) => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
  window.addEventListener('dragover', (e) => {
    if (!isFileDrag(e)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = app.library ? 'copy' : 'none';
  });
  window.addEventListener('drop', async (e) => {
    if (!isFileDrag(e)) return;
    e.preventDefault();
    if (app.library) await app.addFiles(e.dataTransfer.files);
  });
}
bindGlobalDrop();

function bindTopbar() {
  const file = document.querySelector('#file');
  document.querySelector('.usb-btn').addEventListener('click', () => file.click());
  file.addEventListener('change', async () => {
    await app.addFiles(file.files);
    file.value = '';
  });
  const panel = document.querySelector('.lessons');
  const toggle = document.querySelector('.lessons-btn');
  toggle.addEventListener('click', () => {
    panel.classList.toggle('open');
    toggle.classList.toggle('on', panel.classList.contains('open'));
  });
  const keys = document.querySelector('.keys');
  document.querySelector('.keys-btn').addEventListener('click', () => keys.classList.toggle('hidden'));
  keys.addEventListener('click', (e) => {
    if (e.target === keys || e.target.closest('.close')) keys.classList.add('hidden');
  });
}

document.querySelector('.start-btn').addEventListener('click', boot);
