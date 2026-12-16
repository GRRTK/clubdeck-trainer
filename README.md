# ClubDeck Trainer

Ein Übungs-Simulator im Browser, mit dem du die Bedienung moderner Club-Player lernst, damit du im Club jede Funktion kennst. Zwei Player, ein einfacher 2-Kanal-Mixer, eingebaute Demo-Tracks und geführte Lektionen. Alles läuft lokal, ohne Installation.

> Unabhängiges Hobby-/Lernprojekt. Bedienlogik und Tastenbezeichnungen orientieren sich an gängigen Club-Playern (z. B. der CDJ-3000-Generation). Es besteht keine Verbindung zu Pioneer DJ / AlphaTheta. Design, Demo-Musik und Texte sind eigenständig.

## Starten

**Variante 1 – Doppelklick:** `index.html` im Browser öffnen (Chrome oder Edge empfohlen).

**Variante 2 – lokaler Server** (falls der Browser `file://` blockiert):

```powershell
python -m http.server 8765
```

Dann <http://localhost:8765> öffnen und auf **Starten** klicken.

## Was du üben kannst

| Bereich | Funktionen |
| --- | --- |
| Transport | PLAY/PAUSE, CUE (Back Cue, Cue setzen, Cue-Vorhören, CUE + PLAY), Real-Time Cue über LOOP IN |
| Hot Cues | 8 Pads A–H, taktgenaues Springen mit QUANTIZE, Hot Cue Loops, Löschen |
| Memory Cues | MEMORY, CUE/LOOP CALL ◀ ▶, DELETE |
| Loops | LOOP IN / OUT, RELOOP/EXIT, 4/8-Beat-Loop, Halbieren/Verdoppeln, IN/OUT ADJUST mit dem Jog, Loop Move per Beat Jump |
| Navigation | BEAT JUMP (1–32 Beats), SEARCH ◀◀ ▶▶, TRACK SEARCH, Needle Search mit Needle Lock |
| Jog Wheel | VINYL-Modus (Scratch auf der Oberseite), CDJ-Modus, Pitch Bend am Ring, Frame-Suche in Pause, JOG ADJUST, VINYL SPEED ADJ (Start/Brake) |
| Tempo | Fader (unten = schneller!), TEMPO RANGE ±6/±10/±16/WIDE, MASTER TEMPO (Key Lock), TEMPO RESET |
| Sync | BEAT SYNC mit Phasen-Lock, MASTER-Übergabe, Phasenmeter und ΔBPM im Display |
| Effekte | SLIP (Scratch, Loop, Reverse, Hot Cue), DIRECTION REV |
| Browse | SOURCE, BROWSE, TAG LIST, SEARCH, MENU, Rotary, BACK, TAG TRACK, Load Lock |
| Mixer | TRIM, 3-Band-EQ, COLOR-Filter, Kanalfader, Crossfader, Pegelanzeigen |

**Lektionen** (Button oben rechts) führen dich Schritt für Schritt durch alles und prüfen automatisch, ob du es richtig gemacht hast. Dazu gehören Beatmatching nach Gehör und ein kompletter Übergang mit EQ-Bass-Tausch.

**Hilfeleiste:** Fahr mit der Maus über ein beliebiges Bedienelement. Unten erscheint, was es tut, plus ein Praxis-Tipp für den Club.

## Eigene Musik

Oben auf **⏏ USB einstecken** klicken oder Dateien direkt auf ein Deck ziehen (MP3, WAV, AIFF, FLAC …). BPM und Beatgrid werden automatisch erkannt (gut bei elektronischer Musik mit durchgehender Kick). Die Dateien bleiben lokal im Browser.

## Tastatur

| | Player 1 | Player 2 |
| --- | --- | --- |
| PLAY/PAUSE | Q | P |
| CUE (halten) | A | L |
| Hot Cue A–D | 1 2 3 4 | 7 8 9 0 |
| LOOP IN / OUT | W / E | U / I |
| RELOOP/EXIT | R | O |
| 4/8 BEAT LOOP | S | K |
| BEAT JUMP ◀ ▶ | Y / X (dt. Tastatur) | , / . |
| BEAT SYNC | F | J |

## Technik

Reines HTML/CSS/JavaScript ohne Build-Schritt und ohne Abhängigkeiten.

- `js/worklet.js`: Audio-Thread (AudioWorklet): variable Geschwindigkeit, Rückwärts, Scratch, sample-genaue Loops, Slip, Master Tempo per Overlap-Add-Timestretch
- `js/deck.js`: Verhalten des Players (Cue-Logik, Hot Cues, Loops, Sync …)
- `js/display.js`: Touch-Display (Wellenform, Beatgrid, Browse)
- `js/analysis.js`: Wellenform, BPM- und Beatgrid-Erkennung
- `js/demo.js`: synthetisierte Demo-Tracks
- `js/lessons.js` / `js/help.js`: Lektionen und Erklärungen

## Grenzen

- Kein Kopfhörer-Cue (nur ein Audioausgang). Vorhören geht über Kanalfader/EQ.
- KEY SYNC, Beat FX und Pro DJ Link werden nur erklärt, nicht simuliert.
- Die Details (z. B. wie genau Hot Cues gelöscht werden oder Werkseinstellungen) können je nach Gerät und Firmware abweichen. Im Zweifel ins Handbuch des Players schauen.
