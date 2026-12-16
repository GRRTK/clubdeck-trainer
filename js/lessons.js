/*
 * Geführte Lektionen. Jeder Schritt prüft automatisch, ob du ihn erledigt hast:
 *  ev:   ein Deck-Ereignis (z. B. 'cue-set'), optional mit Deck-Filter
 *  tick: Bedingung, die pro Frame geprüft wird (hold = so viele Sekunden lang erfüllt)
 *  hl:   Bedienelement, das hervorgehoben wird
 */
const ev = (type, deck, extra) => ({ ev: type, deck, extra });

const LESSONS = [
  {
    id: 'basics',
    title: '1 · Track laden & abspielen',
    intro: 'Die absolute Basis: Track finden, auf das richtige Deck laden, starten und stoppen.',
    steps: [
      { t: 'Drücke auf Player 1 <b>BROWSE</b>.', ...ev('browse-open', 0), hl: 'browse' },
      { t: 'Scrolle mit dem <b>Rotary</b> (Mausrad drüber) und <b>drücke</b> ihn, um einen Track zu laden. Alternativ zweimal auf die Zeile klicken.', ...ev('load', 0), hl: 'rotary' },
      { t: 'Starte mit <b>PLAY/PAUSE</b>.', ...ev('play', 0), hl: 'play' },
      { t: 'Pausiere wieder mit <b>PLAY/PAUSE</b>. Die LED blinkt jetzt.', ...ev('pause', 0), hl: 'play' },
      { t: 'Schalte die Zeitanzeige mit <b>TIME MODE</b> (kurz drücken) um.', ...ev('timemode', 0), hl: 'timemode' },
    ],
  },
  {
    id: 'cue',
    title: '2 · Der CUE-Button',
    intro: 'CUE ist der wichtigste Knopf am Player. Er hat drei Funktionen, je nachdem ob der Track läuft.',
    steps: [
      { t: 'Lade einen Track auf Player 1 (falls noch nicht geschehen) und lass ihn in <b>Pause</b>.', tick: (a) => a.decks[0].track && !a.decks[0].playing, hl: 'browse' },
      { t: 'Dreh in Pause am <b>Jog Wheel</b>, um eine Stelle zu suchen (Frame-Suche).', ...ev('jog-search', 0), hl: 'jog' },
      { t: 'Drück <b>CUE</b>: Damit setzt du an dieser Stelle den Cue-Punkt (oranger Marker).', ...ev('cue-set', 0), hl: 'cue' },
      { t: '<b>Halte CUE</b> gedrückt: Der Track spielt, solange du hältst, und springt beim Loslassen zurück (Cue-Vorhören).', ...ev('cue-preview', 0), hl: 'cue' },
      { t: 'Halte CUE und drücke dabei <b>PLAY</b>, dann lass beide los: Der Track läuft weiter.', ...ev('cue-continue', 0), hl: 'play' },
      { t: 'Drück während der Wiedergabe <b>CUE</b>: <i>Back Cue</i>, also zurück zum Cue-Punkt und Pause.', ...ev('back-cue', 0), hl: 'cue' },
      { t: 'Bonus: <b>LOOP IN/CUE</b> während der Wiedergabe setzt den Cue live (Real-Time Cue). Starte den Track und probier es.', ...ev('loop-in', 0), hl: 'loopin' },
    ],
  },
  {
    id: 'hotcues',
    title: '3 · Hot Cues',
    intro: 'Hot Cues sind Sprungmarken, die du während der Wiedergabe abfeuern kannst.',
    steps: [
      { t: 'Stelle sicher, dass <b>QUANTIZE</b> an ist (LED leuchtet).', tick: (a) => a.decks[0].quantize, hl: 'quantize' },
      { t: 'Starte den Track auf Player 1 und drück ein leeres Pad, z. B. <b>A</b>: Der Hot Cue wird gespeichert.', ...ev('hotcue-set', 0), hl: 'hotcue' },
      { t: 'Lass den Track weiterlaufen und speichere später einen zweiten Hot Cue auf <b>B</b>.', ev: 'hotcue-set', deck: 0, extra: (e, a) => a.decks[0].hotcues.filter(Boolean).length >= 2, hl: 'hotcue' },
      { t: 'Drück während der Wiedergabe ein belegtes Pad: Der Track springt taktgenau dorthin.', ...ev('hotcue-call', 0), hl: 'hotcue' },
      { t: 'Lösche einen Hot Cue: <b>DELETE</b> halten (oder Shift) und das Pad drücken.', ...ev('hotcue-delete', 0), hl: 'delete' },
      { t: 'Speichere einen <b>Memory Cue</b>: Cue setzen, dann <b>MEMORY</b> drücken.', ...ev('memory', 0), hl: 'memory' },
      { t: 'Ruf ihn mit <b>CALL ◀/▶</b> wieder auf.', ...ev('mem-call', 0), hl: 'call' },
    ],
  },
  {
    id: 'loops',
    title: '4 · Loops',
    intro: 'Loops verlängern Intros und Outros und geben dir Zeit beim Übergang.',
    steps: [
      { t: 'Starte Player 1 und drück auf einem Beat <b>LOOP IN</b>.', ...ev('loop-in', 0), hl: 'loopin' },
      { t: 'Ein paar Beats später <b>LOOP OUT</b>: Der Loop läuft.', ...ev('loop-out', 0), hl: 'loopout' },
      { t: 'Verlasse den Loop mit <b>RELOOP/EXIT</b>.', ...ev('loop-exit', 0), hl: 'reloop' },
      { t: 'Spring mit <b>RELOOP/EXIT</b> zurück in den gespeicherten Loop.', ...ev('reloop', 0), hl: 'reloop' },
      { t: 'Verlass ihn wieder und starte einen automatischen Loop mit <b>4/8 BEAT</b>.', ...ev('beatloop', 0), hl: 'beatloop' },
      { t: 'Halbiere den Loop mit <b>◀ CALL</b>.', ...ev('loop-halve', 0), hl: 'call' },
      { t: 'Verdopple ihn mit <b>CALL ▶</b>.', ...ev('loop-double', 0), hl: 'call' },
      { t: 'Verschiebe den Loop mit <b>BEAT JUMP</b> (Loop Move).', ...ev('loop-move', 0), hl: 'beatjump' },
      { t: 'Drück bei laufendem Loop <b>LOOP OUT</b> (OUT ADJUST) und dreh am Jog, um das Ende zu verschieben.', ...ev('loop-adjusted', 0), hl: 'loopout' },
      { t: 'Beende den Loop mit <b>RELOOP/EXIT</b>.', ...ev('loop-exit', 0), hl: 'reloop' },
    ],
  },
  {
    id: 'tempo',
    title: '5 · Tempo, Range & Master Tempo',
    intro: 'Das Tempo ändern, ohne dass es klingt wie ein Chipmunk – und die häufigste Verwechslung im Club vermeiden.',
    steps: [
      { t: 'Starte Player 1 und zieh den <b>TEMPO-Fader nach unten</b>. Das macht den Track <i>schneller</i> (+).', tick: (a) => a.decks[0].playing && a.decks[0].tempoPct() > 2, hl: 'tempo' },
      { t: 'Hör auf die Tonhöhe und schalte dann <b>MASTER TEMPO</b> an: Die Tonhöhe ist wieder original.', ...ev('mt-on', 0), hl: 'mt' },
      { t: 'Schalte mit <b>TEMPO RANGE</b> auf ±16 %.', tick: (a) => a.decks[0].range === 16, hl: 'range' },
      { t: 'Drück <b>TEMPO RESET</b>: Der Track spielt mit 0 %, egal wo der Fader steht.', ...ev('tempo-reset', 0), hl: 'temporeset' },
      { t: 'Schalte TEMPO RESET wieder aus und stelle die Range zurück auf <b>±10</b> oder <b>±6</b>.', tick: (a) => !a.decks[0].tempoReset && a.decks[0].range <= 10, hl: 'range' },
    ],
  },
  {
    id: 'beatmatch',
    title: '6 · Beatmatching nach Gehör',
    intro: 'Die Königsdisziplin – ohne SYNC. Im Display siehst du ΔBPM und PHASE als Kontrolle, aber versuch es zuerst mit den Ohren.',
    steps: [
      { t: 'Lade auf Player 1 und Player 2 zwei <b>verschiedene</b> Demo-Tracks (unterschiedliche BPM).', tick: (a) => a.decks[0].track && a.decks[1].track && Math.abs(a.decks[0].bpm - a.decks[1].bpm) > 1, hl: 'browse' },
      { t: 'Stelle sicher, dass <b>SYNC auf beiden Decks aus</b> ist, und starte Player 1.', tick: (a) => !a.decks[0].synced && !a.decks[1].synced && a.decks[0].playing, hl: 'sync' },
      { t: 'Starte Player 2 auf der „Eins“ (CUE halten, im Takt loslassen oder PLAY).', tick: (a) => a.decks[1].playing, hl: 'play' },
      { t: 'Gleiche mit dem <b>TEMPO-Fader</b> von Player 2 die BPM an (ΔBPM unter 0,05).', tick: (a) => Math.abs(a.decks[0].effBpm() - a.decks[1].effBpm()) < 0.05 && a.decks[0].playing && a.decks[1].playing, hl: 'tempo' },
      { t: 'Korrigiere die Phase mit dem <b>Außenring des Jog Wheels</b> (schubsen/bremsen), bis die Kicks übereinanderliegen. Halte das 4 Sekunden.', hold: 4, tick: (a) => beatmatched(a), hl: 'jog' },
    ],
  },
  {
    id: 'sync',
    title: '7 · SYNC & MASTER',
    intro: 'Sync nimmt dir das Angleichen ab. Du musst aber verstehen, wer Master ist.',
    steps: [
      { t: 'Lade Tracks auf beide Decks und starte Player 1.', tick: (a) => a.decks[0].track && a.decks[1].track && a.decks[0].playing, hl: 'play' },
      { t: 'Mach Player 1 mit <b>MASTER</b> zum Tempo-Master.', tick: (a) => a.masterDeck() === a.decks[0], hl: 'master' },
      { t: 'Drück auf Player 2 <b>BEAT SYNC</b>.', ...ev('sync-on', 1), hl: 'sync' },
      { t: 'Starte Player 2: Er läuft automatisch im Takt.', tick: (a) => a.decks[1].playing && a.decks[1].synced, hl: 'play' },
      { t: 'Ändere das Tempo auf Player 1 (Master). Player 2 folgt.', ...ev('tempo', 0), hl: 'tempo' },
      { t: 'Gib den Master an Player 2 ab: <b>MASTER</b> auf Player 2.', tick: (a) => a.masterDeck() === a.decks[1], hl: 'master' },
    ],
  },
  {
    id: 'slip',
    title: '8 · Slip, Scratch & Reverse',
    intro: 'Effekte, ohne aus der Phrase zu fallen.',
    steps: [
      { t: 'Stelle Player 1 auf <b>VINYL</b>-Modus und schalte <b>SLIP</b> an.', tick: (a) => a.decks[0].jogMode === 'vinyl' && a.decks[0].slip, hl: 'slip' },
      { t: 'Starte den Track und scratche auf der <b>Oberseite</b> des Jog Wheels (Mitte anklicken und ziehen).', ...ev('scratch', 0), hl: 'jog' },
      { t: 'Lass los: Der Track springt dahin, wo er ohne Scratch wäre (Slip-Return).', ...ev('slip-return', 0), hl: 'jog' },
      { t: 'Schalte <b>DIRECTION REV</b> an und nach ein paar Beats wieder aus.', ...ev('reverse-off', 0), hl: 'reverse' },
      { t: 'Starte einen <b>4/8 BEAT</b>-Loop mit Slip und verlasse ihn mit EXIT.', ...ev('loop-exit', 0), extra: (e) => e.deck.slip, hl: 'beatloop' },
      { t: 'Dreh <b>TOUCH/BRAKE</b> nach rechts und drück PAUSE: Plattenspieler-Stopp!', ...ev('pause', 0), extra: (e) => e.deck.vinylBrake > 0.4, hl: 'vinylbrake' },
    ],
  },
  {
    id: 'transition',
    title: '9 · Ein kompletter Übergang',
    intro: 'Alles zusammen: Track 2 im Kopf vorbereiten und sauber übergeben. Nutze EQs und Fader im Mixer.',
    steps: [
      { t: 'Player 1 spielt (Kanalfader 1 offen). Lade auf Player 2 den nächsten Track und setz den Cue auf den ersten Beat.', tick: (a) => a.decks[0].playing && a.decks[1].track && !a.decks[1].playing, hl: 'cue' },
      { t: 'Zieh <b>Kanalfader 2 ganz runter</b> und dreh <b>LOW auf Kanal 2</b> ganz raus.', tick: (a) => mixerVal(1, 'chfader') < 0.05 && mixerKnob(1, 'low') < -0.8, hl: 'eq-low' },
      { t: 'Starte Player 2 auf einem Phrasenanfang (Takt 17, 33 … von Player 1) und gleiche das Tempo an (Sync oder per Hand).', tick: (a) => a.decks[1].playing && Math.abs(a.decks[0].effBpm() - a.decks[1].effBpm()) < 0.1, hl: 'play' },
      { t: 'Fahr Kanalfader 2 hoch.', tick: () => mixerVal(1, 'chfader') > 0.7, hl: 'chfader' },
      { t: 'Tausch die Bässe: LOW auf Kanal 1 raus, LOW auf Kanal 2 rein.', tick: () => mixerKnob(0, 'low') < -0.8 && mixerKnob(1, 'low') > -0.1, hl: 'eq-low' },
      { t: 'Fahr Kanalfader 1 runter. Fertig, Track 2 trägt jetzt!', tick: () => mixerVal(0, 'chfader') < 0.05, hl: 'chfader' },
    ],
  },
];

function beatmatched(a) {
  const [d1, d2] = a.decks;
  if (!d1.playing || !d2.playing || d1.synced || d2.synced) return false;
  if (Math.abs(d1.effBpm() - d2.effBpm()) > 0.08) return false;
  return Math.abs(wrapHalf(d1.phase() - d2.phase())) < 0.05;
}

function mixerVal(ch, cls) {
  const el = document.querySelector(`.mix-ch[data-ch="${ch}"] .${cls}`);
  return el ? +el.value : 0;
}
function mixerKnob(ch, m) {
  const el = document.querySelector(`.mix-ch[data-ch="${ch}"] [data-m="${m}"]`);
  return el && el._knob ? el._knob.value : 0;
}

class LessonRunner {
  constructor(app, panel) {
    this.app = app;
    this.panel = panel;
    this.done = JSON.parse(localStorage.getItem('cdt-lessons-done') || '{}');
    this.cur = null;
    this.step = 0;
    this.holdT = 0;
    app.bus.on((e) => this.onEvent(e));
    this.renderList();
  }

  renderList() {
    this.cur = null;
    this.clearHl();
    const items = LESSONS.map((l) =>
      `<button class="lesson-item${this.done[l.id] ? ' done' : ''}" data-id="${l.id}">
        <span>${l.title}</span><span class="li-state">${this.done[l.id] ? '✓' : '›'}</span></button>`).join('');
    this.panel.innerHTML = `<h2>Lektionen</h2>
      <p class="muted">Jede Lektion prüft automatisch, ob du die Schritte richtig ausführst. Fahr mit der Maus über ein Bedienelement, um unten eine Erklärung zu sehen.</p>
      <div class="lesson-list">${items}</div>
      <button class="link reset-progress">Fortschritt zurücksetzen</button>`;
    this.panel.querySelectorAll('.lesson-item').forEach((b) => b.addEventListener('click', () => this.start(b.dataset.id)));
    this.panel.querySelector('.reset-progress').addEventListener('click', () => {
      this.done = {};
      localStorage.removeItem('cdt-lessons-done');
      this.renderList();
    });
  }

  start(id) {
    this.cur = LESSONS.find((l) => l.id === id);
    this.step = 0;
    this.holdT = 0;
    this.render();
  }

  render() {
    const l = this.cur;
    const steps = l.steps.map((s, i) => {
      const cls = i < this.step ? 'done' : i === this.step ? 'active' : '';
      return `<li class="${cls}"><span class="st-dot">${i < this.step ? '✓' : i + 1}</span><span>${s.t}</span></li>`;
    }).join('');
    const finished = this.step >= l.steps.length;
    this.panel.innerHTML = `<button class="link back-list">‹ Alle Lektionen</button>
      <h2>${l.title}</h2><p class="muted">${l.intro}</p>
      <ol class="steps">${steps}</ol>
      ${finished ? '<div class="lesson-done">Geschafft! 🎉 Wähle die nächste Lektion.</div>' : '<button class="link skip-step">Schritt überspringen</button>'}
      <div class="hold-bar"><div></div></div>`;
    this.panel.querySelector('.back-list').addEventListener('click', () => this.renderList());
    const skip = this.panel.querySelector('.skip-step');
    if (skip) skip.addEventListener('click', () => this.advance());
    this.highlight();
  }

  clearHl() {
    document.querySelectorAll('.hl').forEach((el) => el.classList.remove('hl'));
  }

  highlight() {
    this.clearHl();
    const s = this.cur && this.cur.steps[this.step];
    if (!s || !s.hl) return;
    const deckIdx = s.deck !== undefined ? s.deck : /Player 2/.test(s.t) && !/Player 1/.test(s.t) ? 1 : 0;
    const scope = ['eq-low', 'chfader', 'eq-hi', 'eq-mid', 'trim', 'color'].includes(s.hl)
      ? document.querySelector('.mixer')
      : document.querySelectorAll('.deck')[deckIdx];
    if (scope) scope.querySelectorAll(`[data-ctl="${s.hl}"]`).forEach((el) => el.classList.add('hl'));
  }

  advance() {
    this.step++;
    this.holdT = 0;
    if (this.step >= this.cur.steps.length) {
      this.done[this.cur.id] = true;
      localStorage.setItem('cdt-lessons-done', JSON.stringify(this.done));
    }
    this.render();
  }

  onEvent(e) {
    const s = this.cur && this.cur.steps[this.step];
    if (!s || !s.ev) return;
    if (s.ev !== e.type) return;
    if (s.deck !== undefined && e.deck.index !== s.deck) return;
    if (s.extra && !s.extra(e, this.app)) return;
    this.advance();
  }

  tick(dt) {
    const s = this.cur && this.cur.steps[this.step];
    if (!s || !s.tick) return;
    const ok = s.tick(this.app);
    const bar = this.panel.querySelector('.hold-bar div');
    if (s.hold) {
      this.holdT = ok ? this.holdT + dt : 0;
      if (bar) bar.style.width = Math.min(100, (this.holdT / s.hold) * 100) + '%';
      if (this.holdT >= s.hold) this.advance();
    } else if (ok) {
      this.advance();
    }
  }
}
