/*
 * Erklärungen zu jedem Bedienelement. Erscheinen in der Hilfeleiste unten,
 * sobald du mit der Maus über ein Element fährst.
 * t = Titel, d = was es tut, club = Praxis-Tipp für den Club.
 */
const HELP = {
  display: {
    t: 'Touch-Display',
    d: 'Oben Titel/Artist, darunter die Zoom-Wellenform (Mitte = Abspielposition, rote Striche = Taktanfang), darunter die Übersicht des ganzen Tracks. Unten Zeit, BPM, Tempo-Abweichung, Key und Status.',
    club: 'Die Übersicht antippen = Needle Search (springen). Standardmäßig nur in Pause erlaubt (Needle Lock), damit du live nicht versehentlich springst.',
  },
  source: {
    t: 'SOURCE',
    d: 'Wählt die Quelle: USB-Stick, SD-Karte oder per Pro DJ Link ein anderer Player bzw. ein Rechner mit rekordbox. Im Trainer: DEMO (eingebaut) und USB (deine Dateien).',
    club: 'Im Club steckst du deinen Stick oft in einen Player und alle verlinkten Player sehen ihn. Achte darauf, welches Medium gerade ausgewählt ist.',
  },
  browse: {
    t: 'BROWSE',
    d: 'Öffnet die Trackliste der aktuellen Quelle. Mit dem Rotary scrollen, Rotary drücken = Track laden.',
    club: 'Erneut drücken oder BACK bringt dich zurück zur Wellenform.',
  },
  taglist: {
    t: 'TAG LIST',
    d: 'Zeigt deine getaggten Tracks: eine schnelle Merkliste für das laufende Set.',
    club: 'Während der aktuelle Track läuft, schon die nächsten 3–5 Kandidaten taggen. Dann musst du später nicht lange suchen.',
  },
  search: {
    t: 'SEARCH',
    d: 'Suche nach Titel oder Artist. Am echten Gerät erscheint eine Bildschirmtastatur.',
    club: 'Bei großen Bibliotheken schneller als scrollen.',
  },
  menu: {
    t: 'MENU / Einstellungen',
    d: 'Player-Einstellungen. Im Trainer: Needle Lock, Load Lock und Auto Cue.',
    club: 'Im Club sind die Player oft vom vorherigen DJ eingestellt. Prüf kurz Quantize, Jog-Modus, Tempo-Range und Master Tempo, bevor du anfängst.',
  },
  rotary: {
    t: 'Rotary Selector',
    d: 'Drehen (Mausrad) = durch Listen scrollen. Drücken (Klick) = Auswahl bestätigen bzw. Track laden. Drücken in der Player-Ansicht öffnet BROWSE.',
    club: 'Kontrollier vor dem Laden immer, auf welchem Deck du bist. Auf das falsche, gerade spielende Deck zu laden ist ein Klassiker (Load Lock schützt davor).',
  },
  back: {
    t: 'BACK',
    d: 'Eine Ebene zurück in der Liste bzw. zurück zur Player-Ansicht.',
  },
  tag: {
    t: 'TAG TRACK / REMOVE',
    d: 'Setzt oder entfernt ein Tag beim markierten (in Browse) bzw. geladenen Track.',
  },
  timemode: {
    t: 'TIME MODE / AUTO CUE',
    d: 'Kurz drücken: Zeitanzeige zwischen Restzeit (REMAIN) und Spielzeit (ELAPSED) umschalten. Lang drücken (1 s): Auto Cue an/aus.',
    club: 'REMAIN ist im Club Standard. Die Zeit blinkt rot, wenn der Track gleich endet. Auto Cue setzt beim Laden den Cue auf den ersten hörbaren Ton.',
  },
  hotcue: {
    t: 'HOT CUE A–H',
    d: 'Leeres Pad: speichert die aktuelle Position (bei aktivem Loop den ganzen Loop). Belegtes Pad: springt sofort dorthin und spielt weiter. In Pause: spielt, solange du hältst. Löschen im Trainer: DELETE halten (oder Shift) + Pad.',
    club: 'Mit QUANTIZE springen Hot Cues taktgenau, ohne aus dem Beat zu fallen. Typisch: A = erster Beat, B = Break, C = Drop. Hot Cues aus rekordbox sind auf dem Stick gespeichert.',
  },
  loopin: {
    t: 'LOOP IN / CUE (IN ADJUST)',
    d: 'Setzt den Loop-Startpunkt und gleichzeitig den Cue-Punkt (Real-Time Cue), auch während der Wiedergabe. Bei laufendem Loop: In-Punkt mit dem Jog verschieben (IN ADJUST).',
    club: 'Real-Time Cue: Während der Track spielt, auf dem „Eins“ drücken. Dann ist dort sofort dein Cue.',
  },
  loopout: {
    t: 'LOOP OUT (OUT ADJUST)',
    d: 'Setzt den Endpunkt, der Loop startet sofort. Bei laufendem Loop: Out-Punkt mit dem Jog verschieben (OUT ADJUST).',
    club: 'Mit QUANTIZE rastet der Loop auf Beats ein und läuft sauber im Takt.',
  },
  reloop: {
    t: 'RELOOP / EXIT',
    d: 'Läuft ein Loop: Loop verlassen, der Track spielt normal weiter. Kein Loop aktiv: zum gespeicherten Loop zurückspringen und ihn wieder aktivieren.',
    club: 'Ein Loop im Outro gibt dir Zeit, wenn der Übergang länger braucht. Danach EXIT auf einem Phrasenanfang.',
  },
  beatloop: {
    t: '4/8 BEAT LOOP',
    d: 'Startet sofort einen 4-Beat-Loop ab dem aktuellen Beat. Nochmal drücken = auf 8 Beats verlängern.',
    club: 'Während ein Loop läuft: CALL ◀ halbiert, CALL ▶ verdoppelt die Loop-Länge.',
  },
  call: {
    t: 'CUE/LOOP CALL ◀ ▶',
    d: 'Ruft den vorherigen bzw. nächsten Memory Cue oder Memory Loop auf (Deck geht dort in Pause). Bei aktivem Loop: ◀ halbiert, ▶ verdoppelt den Loop.',
    club: 'Memory Cues (rote Marker) sind gut, um Phrasen wiederzufinden. Hot Cues sind für Sprünge während der Wiedergabe.',
  },
  delete: {
    t: 'DELETE',
    d: 'Löscht den gerade per CALL aufgerufenen Memory Cue. Im Trainer: halten und Hot-Cue-Pad drücken löscht den Hot Cue.',
  },
  memory: {
    t: 'MEMORY',
    d: 'Speichert den aktuellen Cue-Punkt (oder den aktiven Loop) als Memory Cue.',
    club: 'Am echten Gerät werden Memory Cues auf dem Stick abgelegt und sind beim nächsten Gig wieder da.',
  },
  beatjump: {
    t: 'BEAT JUMP ◀ ▶',
    d: 'Springt um die eingestellte Anzahl Beats zurück oder vor. Die Länge wählst du unten rechts im Display. Bei aktivem Loop wird der ganze Loop verschoben (Loop Move).',
    club: 'Hast du dich um einen Takt verzählt, rettest du mit Beat Jump den Übergang, ohne aus dem Takt zu fallen.',
  },
  scan: {
    t: 'SEARCH ◀◀ ▶▶',
    d: 'Gedrückt halten = schnelles Spulen rückwärts/vorwärts.',
  },
  track: {
    t: 'TRACK SEARCH ⏮ ⏭',
    d: '⏮ = an den Anfang des Tracks (nochmal = vorheriger Track), ⏭ = nächster Track in der Liste.',
    club: 'Vorsicht: Das funktioniert auch während der Wiedergabe. Nie auf dem Deck drücken, das gerade auf dem Floor läuft!',
  },
  slip: {
    t: 'SLIP',
    d: 'Im Hintergrund läuft der Track unhörbar weiter, während du scratchst, loopst, rückwärts spielst oder einen Hot Cue hältst. Danach geht es dort weiter, wo der Track ohne deine Aktion wäre. Die Phrase bleibt erhalten.',
    club: 'Perfekt für kurze Effekte (Stutter-Loop, Scratch, Reverse) ohne Risiko: Du landest immer im Takt.',
  },
  quantize: {
    t: 'QUANTIZE',
    d: 'Rastet Cues, Hot Cues, Loops und Beat Jumps auf das Beatgrid ein.',
    club: 'Funktioniert nur so gut wie das Beatgrid aus der Analyse. Bei Live-Drums oder schiefem Grid besser ausschalten.',
  },
  reverse: {
    t: 'DIRECTION REV',
    d: 'Spielt den Track rückwärts. Mit SLIP kehrt er beim Ausschalten zur „richtigen“ Stelle zurück (Slip Reverse).',
  },
  cue: {
    t: 'CUE',
    d: 'Während der Wiedergabe: zurück zum Cue-Punkt und Pause (Back Cue). In Pause an neuer Stelle: setzt dort den Cue. Am Cue-Punkt halten: spielt, solange du hältst (Cue-Vorhören). Mit PLAY während des Haltens läuft der Track danach weiter.',
    club: 'Grundtechnik: Track in Pause, mit dem Jog auf die „Eins“ des ersten Takts, CUE drücken. Dann CUE halten und auf dem Kopfhörer im Takt loslassen bzw. PLAY drücken.',
  },
  play: {
    t: 'PLAY / PAUSE',
    d: 'Startet bzw. pausiert die Wiedergabe. Die LED blinkt in Pause.',
    club: 'Mit VINYL SPEED ADJ. kannst du einstellen, wie schnell der Track anläuft und stoppt (Plattenspieler-Feeling).',
  },
  jog: {
    t: 'Jog Wheel',
    d: 'VINYL-Modus: Oberseite anfassen und ziehen = Scratch, loslassen = weiterspielen. Außenring (oder CDJ-Modus) = Pitch Bend: schneller/langsamer schubsen, um Beats anzugleichen. In Pause = Frame-Suche. Mausrad = feiner Nudge.',
    club: 'Beim Beatmatching nach Gehör zuerst mit dem Tempofader das Tempo angleichen, dann am Außenring die Phase korrigieren. Nicht die Oberseite im Vinyl-Modus anfassen, sonst stoppt der Track!',
  },
  jogmode: {
    t: 'JOG MODE (VINYL / CDJ)',
    d: 'VINYL: Die Oberseite des Jogs ist berührungsempfindlich (Scratch). CDJ: Das ganze Jog Wheel macht nur Pitch Bend.',
    club: 'Wer nicht scratcht, ist im CDJ-Modus oft sicherer beim Beatmatchen.',
  },
  vinylstart: {
    t: 'VINYL SPEED ADJ. – RELEASE/START',
    d: 'Wie schnell der Track nach PLAY bzw. nach dem Loslassen des Jogs auf Tempo kommt. Links = sofort.',
  },
  vinylbrake: {
    t: 'VINYL SPEED ADJ. – TOUCH/BRAKE',
    d: 'Wie schnell der Track bei PAUSE abbremst. Rechts gedreht ergibt einen Plattenspieler-Stopp als Effekt.',
  },
  jogadj: {
    t: 'JOG ADJUST',
    d: 'Empfindlichkeit des Jog Wheels (im Trainer: wie stark Scratch und Bend reagieren).',
  },
  master: {
    t: 'MASTER',
    d: 'Macht dieses Deck zum Tempo-Master. Gesyncte Decks folgen dessen BPM und Phase.',
    club: 'Das Deck, das gerade „trägt“ (auf dem Floor läuft), sollte Master sein.',
  },
  sync: {
    t: 'BEAT SYNC',
    d: 'Übernimmt BPM und Beat-Phase vom Master-Deck und hält sie. Der Tempofader ist dann wirkungslos.',
    club: 'Sync ist ein Werkzeug, kein Ersatz für Ohren: Ist das Beatgrid falsch, ist auch der Sync falsch. Übe Beatmatching unbedingt auch ohne Sync, dann bist du im Club auf alles vorbereitet.',
  },
  keysync: {
    t: 'KEY SYNC',
    d: 'Passt die Tonart an das Master-Deck an (per Key Shift). Im Trainer nicht simuliert, die Demo-Tracks zeigen aber ihren Key.',
    club: 'Harmonisch mischen: Tonarten, die im Quintenzirkel benachbart sind, klingen zusammen gut.',
  },
  range: {
    t: 'TEMPO RANGE',
    d: 'Schaltet den Bereich des Tempofaders um: ±6, ±10, ±16 % und WIDE (±100 %).',
    club: '±6 % für feines Beatmatching, ±16 % für große BPM-Sprünge. Merk dir, wie der Player eingestellt ist!',
  },
  mt: {
    t: 'MASTER TEMPO',
    d: 'Key Lock: Die Tonhöhe bleibt gleich, auch wenn du das Tempo änderst. Aus = schneller klingt höher (wie Vinyl).',
    club: 'Bei kleinen Tempoänderungen meist an. Bei großen Änderungen hört man leichte Artefakte.',
  },
  tempo: {
    t: 'TEMPO-Fader',
    d: 'Ändert das Tempo. Achtung: nach UNTEN = schneller (+), nach OBEN = langsamer (−). Doppelklick = 0 %.',
    club: 'Das ist im Club die häufigste Verwechslung: Plus ist unten, zu dir hin.',
  },
  temporeset: {
    t: 'TEMPO RESET',
    d: 'Spielt den Track mit Original-Tempo (0 %), egal wo der Fader steht. Nochmal drücken = Fader gilt wieder.',
  },
  usb: {
    t: 'USB einstecken (Trainer)',
    d: 'Lädt eigene Audiodateien (MP3, WAV, AIFF, FLAC …) in die Quelle USB. BPM und Beatgrid werden automatisch erkannt. Du kannst Dateien auch direkt auf ein Deck ziehen.',
    club: 'Am echten Player: Tracks in rekordbox analysieren und auf einen Stick exportieren (FAT32/exFAT). Dann sind Beatgrids, Cues und Wellenformen schon fertig.',
  },
  trim: { t: 'TRIM', d: 'Eingangsverstärkung des Kanals. Damit alle Tracks gleich laut sind, bevor der Fader kommt.', club: 'Pegel so einstellen, dass die Anzeige nicht dauerhaft rot ist.' },
  'eq-hi': { t: 'EQ HI', d: 'Höhen (Hi-Hats, Becken). Ganz links = fast weg (Kill).' },
  'eq-mid': { t: 'EQ MID', d: 'Mitten (Vocals, Synths, Snare).' },
  'eq-low': {
    t: 'EQ LOW',
    d: 'Bässe (Kick, Bassline).',
    club: 'Goldene Regel beim Übergang: Nie zwei Basslines gleichzeitig voll laufen lassen, sondern den Bass tauschen.',
  },
  color: { t: 'COLOR / FILTER', d: 'Links = Tiefpass (dumpf), rechts = Hochpass (dünn). Mitte = aus.' },
  chfader: { t: 'Kanalfader', d: 'Lautstärke des Kanals.' },
  xfader: { t: 'Crossfader', d: 'Blendet zwischen Kanal 1 (links) und Kanal 2 (rechts).', club: 'Viele Club-DJs lassen ihn in der Mitte und mischen nur mit den Kanalfadern.' },
  mastervol: { t: 'MASTER', d: 'Gesamtlautstärke.' },
};
