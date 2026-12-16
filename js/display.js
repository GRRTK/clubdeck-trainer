/*
 * Touch-Display eines Decks: Player-Ansicht (Canvas) und Browse-Ansicht (HTML-Liste).
 */
class DeckDisplay {
  constructor(deck, root) {
    this.deck = deck;
    this.app = deck.app;
    this.root = root;
    this.canvas = root.querySelector('canvas');
    this.g = this.canvas.getContext('2d');
    this.browseEl = root.querySelector('.browse');
    this.hits = [];
    this.overview = null;
    this.overviewTrack = null;
    this.browse = { open: false, mode: 'list', source: 'DEMO', index: 0, query: '' };
    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.canvas.addEventListener('pointerdown', (e) => this.onClick(e));
    this.browseEl.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.rotate(Math.sign(e.deltaY));
    }, { passive: false });
  }

  resize() {
    const r = this.canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    this.W = Math.max(200, r.width);
    this.H = Math.max(150, r.height);
    this.canvas.width = Math.round(this.W * dpr);
    this.canvas.height = Math.round(this.H * dpr);
    this.g.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.overviewTrack = null;
  }

  // ---------- Player-Ansicht ----------
  waveColor(a, i) {
    const l = a.low[i];
    const m = a.mid[i];
    const h = a.high[i];
    const s = l + m + h + 1e-6;
    const r = (l * 40 + m * 255 + h * 235) / s;
    const gg = (l * 120 + m * 160 + h * 245) / s;
    const b = (l * 255 + m * 50 + h * 255) / s;
    return `rgb(${r | 0},${gg | 0},${b | 0})`;
  }

  buildOverview() {
    const d = this.deck;
    const a = d.track.analysis;
    const w = Math.round(this.W - 20);
    const h = 34;
    const c = document.createElement('canvas');
    const dpr = window.devicePixelRatio || 1;
    c.width = w * dpr;
    c.height = h * dpr;
    const g = c.getContext('2d');
    g.scale(dpr, dpr);
    const n = a.peak.length;
    for (let x = 0; x < w; x++) {
      const i0 = Math.floor((x / w) * n);
      const i1 = Math.max(i0 + 1, Math.floor(((x + 1) / w) * n));
      let pk = 0;
      let best = i0;
      for (let i = i0; i < i1 && i < n; i++) {
        if (a.peak[i] > pk) {
          pk = a.peak[i];
          best = i;
        }
      }
      g.fillStyle = this.waveColor(a, best);
      const hh = Math.max(1, pk * (h - 2));
      g.fillRect(x, h - hh, 1, hh);
    }
    this.overview = c;
    this.overviewW = w;
    this.overviewTrack = d.track;
  }

  render(now) {
    const d = this.deck;
    const g = this.g;
    const W = this.W;
    const H = this.H;
    this.hits = [];
    g.fillStyle = '#05070a';
    g.fillRect(0, 0, W, H);

    if (!d.track) {
      g.fillStyle = '#6b7684';
      g.font = '600 15px Inter, system-ui, sans-serif';
      g.textAlign = 'center';
      g.fillText('Kein Track geladen', W / 2, H / 2 - 14);
      g.font = '12px Inter, system-ui, sans-serif';
      g.fillText('BROWSE drücken, Track wählen, Rotary drücken (oder Datei hierher ziehen)', W / 2, H / 2 + 8);
      g.textAlign = 'left';
      this.drawHotStrip(H - 22);
      this.drawToast(now);
      return;
    }
    if (this.overviewTrack !== d.track) this.buildOverview();

    const a = d.track.analysis;
    const sr = d.sr;
    const p = d.pos();
    const ps = p / sr;
    const dur = d.track.duration;

    // Kopfzeile
    g.font = '700 14px Inter, system-ui, sans-serif';
    g.fillStyle = '#e8edf3';
    this.text(d.track.title, 10, 18, W - 150);
    g.font = '12px Inter, system-ui, sans-serif';
    g.fillStyle = '#8d99a8';
    this.text(d.track.artist, 10, 33, W - 150);
    g.textAlign = 'right';
    g.fillStyle = '#5eead4';
    g.font = '700 11px Inter, system-ui, sans-serif';
    g.fillText(`DECK ${d.index + 1} · ${d.track.source === 'USB' ? 'USB' : 'DEMO'}`, W - 10, 18);
    if (this.app.masterDeck() === d) {
      g.fillStyle = '#fb923c';
      g.fillText('MASTER', W - 10, 33);
    } else if (d.synced) {
      g.fillStyle = '#60a5fa';
      g.fillText('SYNC', W - 10, 33);
    }
    g.textAlign = 'left';

    // Zoom-Wellenform
    const zy = 42;
    const zh = Math.round(H * 0.34);
    const mid = zy + zh / 2;
    const pxs = W / d.zoom;
    const binRate = a.binRate;
    const L = d.loop;
    g.fillStyle = '#0b0f14';
    g.fillRect(0, zy, W, zh);
    if (L.end > L.start) {
      const x0 = W / 2 + (L.start / sr - ps) * pxs;
      const x1 = W / 2 + (L.end / sr - ps) * pxs;
      g.fillStyle = L.active ? 'rgba(250,204,21,0.18)' : 'rgba(250,204,21,0.07)';
      g.fillRect(x0, zy, x1 - x0, zh);
    }
    for (let x = 0; x < W; x++) {
      const t0 = ps + (x - W / 2) / pxs;
      const i0 = Math.floor(t0 * binRate);
      const i1 = Math.max(i0 + 1, Math.floor((t0 + 1 / pxs) * binRate));
      if (i1 <= 0 || i0 >= a.peak.length) continue;
      let pk = 0;
      let best = Math.max(0, i0);
      for (let i = Math.max(0, i0); i < i1 && i < a.peak.length; i++) {
        if (a.peak[i] > pk) {
          pk = a.peak[i];
          best = i;
        }
      }
      const hh = pk * (zh / 2 - 2);
      g.fillStyle = this.waveColor(a, best);
      g.fillRect(x, mid - hh, 1, hh * 2);
    }
    // Beatgrid
    const bl = 60 / d.bpm;
    const fb = d.track.firstBeat;
    const tStart = ps - W / 2 / pxs;
    const tEnd = ps + W / 2 / pxs;
    let bi = Math.ceil((tStart - fb) / bl);
    for (; fb + bi * bl < tEnd; bi++) {
      const x = W / 2 + (fb + bi * bl - ps) * pxs;
      const down = ((bi % 4) + 4) % 4 === 0;
      g.fillStyle = down ? 'rgba(248,113,113,0.85)' : 'rgba(255,255,255,0.28)';
      g.fillRect(Math.round(x), zy, 1, down ? 8 : 5);
      g.fillRect(Math.round(x), zy + zh - (down ? 8 : 5), 1, down ? 8 : 5);
      if (down && pxs * bl * 4 > 60) {
        g.font = '9px Inter, system-ui, sans-serif';
        g.fillStyle = 'rgba(255,255,255,0.45)';
        g.fillText(String(Math.floor(bi / 4) + 1), x + 2, zy + 16);
      }
    }
    // Memory Cues
    for (const m of d.memCues) this.zoomMarker(m.pos / sr, ps, pxs, zy, zh, '#ef4444', '', true);
    // Hot Cues
    d.hotcues.forEach((h, i) => {
      if (h) this.zoomMarker(h.pos / sr, ps, pxs, zy, zh, HOTCUE_COLORS[i], HOTCUE_NAMES[i]);
    });
    // Cue
    this.zoomMarker(d.cuePos / sr, ps, pxs, zy, zh, '#fb923c', 'CUE');
    // Playhead
    g.fillStyle = '#ffffff';
    g.fillRect(W / 2 - 1, zy, 2, zh);
    // Zoom-Tasten
    this.button(W - 52, zy + 4, 20, 16, '−', () => (d.zoom = Math.min(32, d.zoom * 2)));
    this.button(W - 28, zy + 4, 20, 16, '+', () => (d.zoom = Math.max(2, d.zoom / 2)));

    // Übersicht (Needle Search)
    const oy = zy + zh + 6;
    const ow = this.overviewW;
    const ox = 10;
    const oh = 34;
    g.drawImage(this.overview, ox, oy, ow, oh);
    const px = ox + (ps / dur) * ow;
    g.fillStyle = 'rgba(0,0,0,0.5)';
    g.fillRect(ox, oy, px - ox, oh);
    if (L.end > L.start) {
      g.fillStyle = L.active ? 'rgba(250,204,21,0.45)' : 'rgba(250,204,21,0.2)';
      g.fillRect(ox + (L.start / sr / dur) * ow, oy + oh, Math.max(2, ((L.end - L.start) / sr / dur) * ow), 3);
    }
    const omark = (t, col) => {
      g.fillStyle = col;
      g.fillRect(ox + (t / dur) * ow - 1, oy + oh - 6, 3, 6);
    };
    d.memCues.forEach((m) => omark(m.pos / sr, '#ef4444'));
    d.hotcues.forEach((h, i) => h && omark(h.pos / sr, HOTCUE_COLORS[i]));
    omark(d.cuePos / sr, '#fb923c');
    g.fillStyle = '#fff';
    g.fillRect(px - 1, oy - 2, 2, oh + 4);
    this.hits.push({ x: ox, y: oy, w: ow, h: oh, fn: (x) => d.needle(clamp((x - ox) / ow, 0, 1)) });

    // Info-Zeile
    const iy = oy + oh + 10;
    const rem = Math.max(0, dur - ps);
    const tval = d.timeMode === 'remain' ? rem : ps;
    g.font = '600 9px Inter, system-ui, sans-serif';
    g.fillStyle = '#8d99a8';
    g.fillText(d.timeMode === 'remain' ? 'REMAIN' : 'ELAPSED', 10, iy + 8);
    g.font = '700 22px "JetBrains Mono", ui-monospace, monospace';
    const warn = d.timeMode === 'remain' && rem < 30 && d.playing && Math.floor(now / 400) % 2 === 0;
    g.fillStyle = warn ? '#f87171' : '#e8edf3';
    g.fillText((d.timeMode === 'remain' ? '-' : '') + fmtTime(tval), 10, iy + 32);
    this.hits.push({ x: 10, y: iy, w: 110, h: 38, fn: () => d.toggleTimeMode() });

    const bx = Math.round(W * 0.27);
    g.font = '600 9px Inter, system-ui, sans-serif';
    g.fillStyle = '#8d99a8';
    g.fillText('BPM', bx, iy + 8);
    g.font = '700 22px "JetBrains Mono", ui-monospace, monospace';
    g.fillStyle = d.synced ? '#93c5fd' : '#e8edf3';
    g.fillText(d.effBpm().toFixed(2), bx, iy + 32);
    const pct = d.tempoPct();
    g.font = '600 11px "JetBrains Mono", ui-monospace, monospace';
    g.fillStyle = d.tempoReset ? '#fb923c' : '#cbd5e1';
    const range = d.range === 100 ? 'WIDE' : '±' + d.range;
    g.fillText(`${pct >= 0 ? '+' : ''}${pct.toFixed(2)}% ${range}`, bx, iy + 48);

    const kx = Math.round(W * 0.5);
    g.font = '600 9px Inter, system-ui, sans-serif';
    g.fillStyle = '#8d99a8';
    g.fillText('KEY', kx, iy + 8);
    g.font = '700 18px Inter, system-ui, sans-serif';
    g.fillStyle = '#a7f3d0';
    g.fillText(d.track.key, kx, iy + 32);
    const bb = d.barBeat(p);
    g.font = '600 9px Inter, system-ui, sans-serif';
    g.fillStyle = '#8d99a8';
    g.fillText('BAR', kx + 40, iy + 8);
    g.font = '700 18px "JetBrains Mono", ui-monospace, monospace';
    g.fillStyle = '#e8edf3';
    g.fillText(bb.bar > 0 ? `${bb.bar}.${bb.beat}` : '—', kx + 40, iy + 32);

    // Beat-Anzeige (4 Felder) + Phasenmeter zum Master
    const px0 = kx + 40;
    for (let k = 0; k < 4; k++) {
      g.fillStyle = bb.beat === k + 1 && bb.bar > 0 ? (k === 0 ? '#f87171' : '#e8edf3') : '#1f2933';
      g.fillRect(px0 + k * 14, iy + 42, 11, 6);
    }
    const m = this.app.masterDeck();
    if (m && m !== d && m.playing && d.playing) {
      const diff = wrapHalf(d.phase() - m.phase());
      const mx = kx + 108;
      const mw = Math.min(140, W - mx - 10);
      g.font = '600 9px Inter, system-ui, sans-serif';
      g.fillStyle = '#8d99a8';
      g.fillText('PHASE', mx, iy + 8);
      g.fillStyle = '#1f2933';
      g.fillRect(mx, iy + 16, mw, 8);
      g.fillStyle = '#e8edf3';
      g.fillRect(mx + mw / 2, iy + 14, 1, 12);
      g.fillStyle = Math.abs(diff) < 0.04 ? '#34d399' : '#fb923c';
      g.fillRect(mx + mw / 2 + diff * mw - 3, iy + 15, 6, 10);
      const bd = d.effBpm() - m.effBpm();
      g.font = '600 10px "JetBrains Mono", ui-monospace, monospace';
      g.fillStyle = Math.abs(bd) < 0.05 ? '#34d399' : '#cbd5e1';
      g.fillText(`ΔBPM ${bd >= 0 ? '+' : ''}${bd.toFixed(2)}`, mx, iy + 40);
    }

    // Status-Chips
    let cx = 10;
    const cy = iy + 60;
    const chip = (label, on, col = '#5eead4') => {
      g.font = '700 9px Inter, system-ui, sans-serif';
      const w = g.measureText(label).width + 10;
      g.fillStyle = on ? col : '#151b22';
      g.fillRect(cx, cy, w, 15);
      g.fillStyle = on ? '#05070a' : '#4b5563';
      g.fillText(label, cx + 5, cy + 11);
      cx += w + 4;
    };
    chip('Q', d.quantize, '#f87171');
    chip('MT', d.masterTempo, '#fb923c');
    chip('SLIP', d.slip, '#a78bfa');
    chip('REV', d.reverse, '#f87171');
    chip(d.jogMode === 'vinyl' ? 'VINYL' : 'CDJ', true, '#94a3b8');
    chip('A.CUE', d.autoCue, '#94a3b8');
    if (L.active) chip(`LOOP ${fmtBeats(L.beats)}`, true, '#facc15');
    if (d.adjust) chip(d.adjust === 'in' ? 'IN ADJUST' : 'OUT ADJUST', Math.floor(now / 300) % 2 === 0, '#facc15');
    if (d.slipReason) chip('SLIP ►', true, '#a78bfa');

    // Beat-Jump-Auswahl (Touch)
    g.font = '600 9px Inter, system-ui, sans-serif';
    g.fillStyle = '#8d99a8';
    const jx0 = W - BEAT_JUMP_SIZES.length * 24 - 10;
    g.fillText('BEAT JUMP', jx0 - 58, cy + 11);
    BEAT_JUMP_SIZES.forEach((s, k) => {
      const x = jx0 + k * 24;
      const on = d.beatJumpSize === s;
      g.fillStyle = on ? '#5eead4' : '#151b22';
      g.fillRect(x, cy, 21, 15);
      g.fillStyle = on ? '#05070a' : '#94a3b8';
      g.textAlign = 'center';
      g.fillText(String(s), x + 10.5, cy + 11);
      g.textAlign = 'left';
      this.hits.push({ x, y: cy, w: 21, h: 15, fn: () => { d.beatJumpSize = s; d.emit('beatjump-size'); } });
    });

    this.drawHotStrip(H - 22);
    this.drawToast(now);
  }

  zoomMarker(t, ps, pxs, zy, zh, col, label, small) {
    const g = this.g;
    const x = this.W / 2 + (t - ps) * pxs;
    if (x < -20 || x > this.W + 20) return;
    g.fillStyle = col;
    g.fillRect(x - 0.5, zy, 1.5, zh);
    g.beginPath();
    g.moveTo(x - 5, zy);
    g.lineTo(x + 5, zy);
    g.lineTo(x, zy + 6);
    g.fill();
    if (label && !small) {
      g.font = '700 9px Inter, system-ui, sans-serif';
      const w = g.measureText(label).width + 6;
      g.fillRect(x + 1, zy + zh - 13, w, 13);
      g.fillStyle = '#05070a';
      g.fillText(label, x + 4, zy + zh - 3);
    }
  }

  drawHotStrip(y) {
    const g = this.g;
    const d = this.deck;
    const w = (this.W - 20) / 8;
    for (let i = 0; i < 8; i++) {
      const h = d.hotcues[i];
      const x = 10 + i * w;
      g.fillStyle = h ? HOTCUE_COLORS[i] : '#111820';
      g.fillRect(x + 1, y, w - 2, 18);
      g.fillStyle = h ? '#05070a' : '#3b4654';
      g.font = '700 10px Inter, system-ui, sans-serif';
      g.fillText(HOTCUE_NAMES[i] + (h ? (h.loop ? '  LOOP' : '  ' + fmtTime(h.pos / d.sr)) : ''), x + 6, y + 13);
    }
  }

  drawToast(now) {
    const t = this.deck.toastMsg;
    if (!t || now > t.until) return;
    const g = this.g;
    g.font = '700 13px Inter, system-ui, sans-serif';
    const w = g.measureText(t.msg).width + 24;
    const x = (this.W - w) / 2;
    const y = this.H / 2 - 18;
    g.fillStyle = 'rgba(15,23,32,0.94)';
    g.fillRect(x, y, w, 32);
    g.strokeStyle = '#5eead4';
    g.strokeRect(x + 0.5, y + 0.5, w - 1, 31);
    g.fillStyle = '#e8edf3';
    g.fillText(t.msg, x + 12, y + 21);
  }

  button(x, y, w, h, label, fn) {
    const g = this.g;
    g.fillStyle = 'rgba(21,27,34,0.9)';
    g.fillRect(x, y, w, h);
    g.fillStyle = '#cbd5e1';
    g.font = '700 12px Inter, system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText(label, x + w / 2, y + h - 4);
    g.textAlign = 'left';
    this.hits.push({ x, y, w, h, fn });
  }

  text(s, x, y, maxW) {
    const g = this.g;
    if (g.measureText(s).width <= maxW) {
      g.fillText(s, x, y);
      return;
    }
    while (s.length > 1 && g.measureText(s + '…').width > maxW) s = s.slice(0, -1);
    g.fillText(s + '…', x, y);
  }

  onClick(e) {
    const r = this.canvas.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    for (let k = this.hits.length - 1; k >= 0; k--) {
      const h = this.hits[k];
      if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) {
        h.fn(x, y);
        return;
      }
    }
  }

  // ---------- Browse-Ansicht ----------
  openBrowse(mode, source) {
    const b = this.browse;
    b.open = true;
    b.mode = mode;
    if (source) b.source = source;
    b.index = 0;
    if (mode === 'list' && this.deck.track) {
      const i = this.items().findIndex((it) => it.track === this.deck.track);
      if (i >= 0) b.index = i;
    }
    this.renderBrowse();
    this.deck.emit('browse-open', { mode, source: b.source });
  }

  closeBrowse() {
    this.browse.open = false;
    this.renderBrowse();
  }

  items() {
    const b = this.browse;
    const lib = this.app.library;
    if (b.mode === 'source') {
      return [
        { label: 'DEMO', sub: `Eingebaute Übungstracks (${lib.list('DEMO').length})`, act: () => this.openBrowse('list', 'DEMO') },
        { label: 'USB', sub: `Deine Dateien (${lib.list('USB').length}) – mit „USB einstecken“ hinzufügen`, act: () => this.openBrowse('list', 'USB') },
      ];
    }
    if (b.mode === 'menu') {
      const s = this.app.settings;
      return [
        { label: 'NEEDLE LOCK', sub: s.needleLock ? 'AN – Needle Search nur in Pause' : 'AUS – Needle Search auch beim Spielen', act: () => { s.needleLock = !s.needleLock; this.renderBrowse(); } },
        { label: 'LOAD LOCK', sub: s.loadLock ? 'AN – kein Laden auf ein spielendes Deck' : 'AUS – Laden auch während der Wiedergabe', act: () => { s.loadLock = !s.loadLock; this.renderBrowse(); } },
        { label: 'AUTO CUE', sub: this.deck.autoCue ? 'AN – Cue springt beim Laden auf den ersten Ton' : 'AUS – Cue am Trackanfang', act: () => { this.deck.toggleAutoCue(); this.renderBrowse(); } },
      ];
    }
    let list = b.mode === 'tag' ? lib.list('TAG') : lib.list(b.source);
    if (b.mode === 'search' && b.query) {
      const q = b.query.toLowerCase();
      list = lib.tracks.filter((t) => (t.title + ' ' + t.artist).toLowerCase().includes(q));
    } else if (b.mode === 'search') {
      list = lib.tracks;
    }
    return list.map((t) => ({ track: t, act: () => this.loadSelected(t) }));
  }

  loadSelected(t) {
    if (this.deck.load(t)) this.closeBrowse();
  }

  rotate(dir) {
    if (!this.browse.open) return;
    const n = this.items().length;
    if (!n) return;
    this.browse.index = clamp(this.browse.index + dir, 0, n - 1);
    this.renderBrowse();
  }

  push() {
    if (!this.browse.open) {
      this.openBrowse('list');
      return;
    }
    const it = this.items()[this.browse.index];
    if (it) it.act();
  }

  back() {
    const b = this.browse;
    if (!b.open) return;
    if (b.mode === 'list') this.openBrowse('source');
    else this.closeBrowse();
  }

  selectedTrack() {
    if (!this.browse.open) return this.deck.track;
    const it = this.items()[this.browse.index];
    return it && it.track ? it.track : null;
  }

  renderBrowse() {
    const b = this.browse;
    const el = this.browseEl;
    el.classList.toggle('hidden', !b.open);
    if (!b.open) return;
    const titles = { list: b.source, tag: 'TAG LIST', search: 'SEARCH', source: 'SOURCE', menu: 'MENU' };
    const items = this.items();
    let html = `<div class="b-head"><span>${titles[b.mode]}</span><span class="b-hint">Rotary = scrollen · drücken = laden · BACK = zurück</span></div>`;
    if (b.mode === 'search') html += `<input class="b-search" placeholder="Titel oder Artist…" value="${escapeHtml(b.query)}">`;
    html += '<div class="b-list">';
    if (!items.length) {
      const empty = b.mode === 'tag' ? 'Noch keine Tracks getaggt – TAG TRACK drücken'
        : b.source === 'USB' ? 'Keine eigenen Dateien – oben „USB einstecken“ klicken' : 'Keine Einträge';
      html += `<div class="b-empty">${empty}</div>`;
    }
    items.forEach((it, i) => {
      const sel = i === b.index ? ' sel' : '';
      if (it.track) {
        const t = it.track;
        const loadedOn = this.app.decks.filter((dk) => dk.track === t).map((dk) => dk.index + 1);
        html += `<div class="b-row${sel}" data-i="${i}">
          <span class="b-tag">${t.tagged ? '●' : ''}</span>
          <span class="b-title">${escapeHtml(t.title)}<small>${escapeHtml(t.artist)}</small></span>
          <span class="b-bpm">${t.bpm.toFixed(1)}</span>
          <span class="b-key">${escapeHtml(t.key)}</span>
          <span class="b-time">${fmtTime(t.duration, true)}</span>
          <span class="b-deck">${loadedOn.length ? 'D' + loadedOn.join('/') : ''}</span>
        </div>`;
      } else {
        html += `<div class="b-row${sel}" data-i="${i}"><span class="b-title">${it.label}<small>${it.sub}</small></span></div>`;
      }
    });
    html += '</div>';
    el.innerHTML = html;
    el.querySelectorAll('.b-row').forEach((row) => {
      row.addEventListener('click', () => {
        const i = +row.dataset.i;
        if (b.index === i) this.push();
        else {
          b.index = i;
          this.renderBrowse();
        }
      });
      row.addEventListener('dblclick', () => {
        b.index = +row.dataset.i;
        this.push();
      });
    });
    const input = el.querySelector('.b-search');
    if (input) {
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
      input.addEventListener('input', () => {
        b.query = input.value;
        b.index = 0;
        this.renderBrowse();
      });
    }
    const selRow = el.querySelector('.b-row.sel');
    if (selRow) selRow.scrollIntoView({ block: 'nearest' });
  }
}

function fmtTime(s, short) {
  s = Math.max(0, s);
  const m = Math.floor(s / 60);
  const sec = s - m * 60;
  if (short) return `${m}:${String(Math.floor(sec)).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${sec.toFixed(1).padStart(4, '0')}`;
}

function fmtBeats(b) {
  if (Math.abs(b - Math.round(b)) < 0.02) return String(Math.round(b));
  const inv = 1 / b;
  if (Math.abs(inv - Math.round(inv)) < 0.02) return '1/' + Math.round(inv);
  return b.toFixed(2);
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
