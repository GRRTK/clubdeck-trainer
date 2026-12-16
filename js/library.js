/*
 * Bibliothek: Demo-Tracks ("DEMO") und eigene Dateien ("USB").
 * Cues und Hot Cues werden am Track gespeichert – wie bei einem exportierten USB-Stick
 * sind sie also wieder da, wenn du den Track erneut lädst.
 */
class Library {
  constructor(engine) {
    this.engine = engine;
    this.tracks = [];
    this.nextId = 1;
    this.listeners = [];
  }

  onChange(fn) {
    this.listeners.push(fn);
  }

  changed() {
    this.listeners.forEach((fn) => fn());
  }

  makeTrack(buffer, meta) {
    const analysis = Analysis.analyzeBuffer(buffer, meta.bpm ? { bpm: meta.bpm, firstBeat: meta.firstBeat || 0 } : {});
    const t = {
      id: this.nextId++,
      title: meta.title,
      artist: meta.artist || '',
      key: meta.key || '—',
      source: meta.source,
      buffer,
      analysis,
      bpm: analysis.bpm,
      firstBeat: analysis.firstBeat,
      autoCue: analysis.autoCue,
      duration: buffer.duration,
      tagged: false,
      cues: { hot: new Array(8).fill(null), mem: [] },
    };
    this.tracks.push(t);
    return t;
  }

  async addDemos(onProgress) {
    const demos = await DemoTracks.createAll(this.engine.sampleRate);
    for (const d of demos) {
      if (onProgress) onProgress(d.spec.title);
      await tick();
      this.makeTrack(d.buffer, { ...d.spec, source: 'DEMO', firstBeat: 0 });
    }
    this.changed();
  }

  async addFiles(files, onProgress) {
    const added = [];
    for (const f of files) {
      if (!/^audio\//.test(f.type) && !/\.(mp3|wav|aiff?|flac|ogg|m4a|aac)$/i.test(f.name)) continue;
      if (onProgress) onProgress(f.name);
      await tick();
      try {
        const data = await f.arrayBuffer();
        const buffer = await this.engine.ctx.decodeAudioData(data);
        const base = f.name.replace(/\.[^.]+$/, '');
        let artist = '';
        let title = base;
        const m = base.match(/^(.+?)\s+-\s+(.+)$/);
        if (m) {
          artist = m[1];
          title = m[2];
        }
        added.push(this.makeTrack(buffer, { title, artist, source: 'USB' }));
      } catch (e) {
        console.warn('Konnte Datei nicht dekodieren', f.name, e);
      }
    }
    this.changed();
    return added;
  }

  list(source) {
    if (source === 'TAG') return this.tracks.filter((t) => t.tagged);
    return this.tracks.filter((t) => t.source === source);
  }
}

function tick() {
  return new Promise((r) => setTimeout(r, 0));
}
