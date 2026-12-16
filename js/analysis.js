/*
 * Track-Analyse: Wellenform (3 Frequenzbänder), BPM, erster Beat (Beatgrid) und Auto-Cue.
 * Einfache, schnelle Verfahren – gut genug für elektronische Musik mit durchgehender Kick.
 */
const Analysis = (() => {
  const BIN_RATE = 150; // Wellenform-Auflösung: Bins pro Sekunde

  function analyzeBuffer(buffer, known = {}) {
    const sr = buffer.sampleRate;
    const n = buffer.length;
    const L = buffer.getChannelData(0);
    const R = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : L;
    const hop = Math.max(1, Math.round(sr / BIN_RATE));
    const nb = Math.ceil(n / hop);
    const peak = new Float32Array(nb);
    const low = new Float32Array(nb);
    const mid = new Float32Array(nb);
    const high = new Float32Array(nb);

    const aLow = 1 - Math.exp((-2 * Math.PI * 200) / sr);
    const aHi = 1 - Math.exp((-2 * Math.PI * 2500) / sr);
    let lp = 0;
    let lp2 = 0;
    let autoCue = -1;

    for (let b = 0; b < nb; b++) {
      const s0 = b * hop;
      const s1 = Math.min(n, s0 + hop);
      let pk = 0;
      let el = 0;
      let em = 0;
      let eh = 0;
      for (let i = s0; i < s1; i++) {
        const x = (L[i] + R[i]) * 0.5;
        lp += aLow * (x - lp);
        lp2 += aHi * (x - lp2);
        const h = x - lp2;
        const m = lp2 - lp;
        const ax = x < 0 ? -x : x;
        if (ax > pk) pk = ax;
        el += lp * lp;
        em += m * m;
        eh += h * h;
        if (autoCue < 0 && ax > 0.01) autoCue = i;
      }
      const c = Math.max(1, s1 - s0);
      peak[b] = pk;
      low[b] = Math.sqrt(el / c);
      mid[b] = Math.sqrt(em / c);
      high[b] = Math.sqrt(eh / c);
    }

    normalize(low);
    normalize(mid);
    normalize(high);
    const pmax = normalize(peak);

    const binRate = sr / hop;
    let bpm = known.bpm;
    let firstBeat = known.firstBeat;
    if (!bpm) {
      const det = detectBpm(low, mid, binRate);
      bpm = det.bpm;
      firstBeat = det.firstBeat;
    }
    if (firstBeat === undefined) firstBeat = 0;

    return {
      binRate,
      peak,
      low,
      mid,
      high,
      gain: pmax,
      bpm,
      firstBeat,
      autoCue: autoCue < 0 ? 0 : autoCue / sr,
      duration: n / sr,
    };
  }

  function normalize(a) {
    let m = 0;
    for (let i = 0; i < a.length; i++) if (a[i] > m) m = a[i];
    if (m > 0) for (let i = 0; i < a.length; i++) a[i] /= m;
    return m;
  }

  // Onset-Hüllkurve falten: für jeden BPM-Kandidaten werden alle Onsets nach ihrer
  // Beat-Phase einsortiert. Beim richtigen Tempo stapeln sie sich in einem Fach.
  function detectBpm(low, mid, rate) {
    const nb = low.length;
    const onset = new Float32Array(nb);
    for (let b = 1; b < nb; b++) {
      const d = low[b] - low[b - 1] + 0.3 * (mid[b] - mid[b - 1]);
      onset[b] = d > 0 ? d : 0;
    }
    const span = Math.min(nb, Math.round(rate * 90));
    const s = Math.max(0, Math.floor((nb - span) / 2));
    const e = s + span;
    const NB = 32;
    const h = new Float32Array(NB);

    function score(bpm) {
      const period = (rate * 60) / bpm;
      h.fill(0);
      let sum = 0;
      for (let b = s; b < e; b++) {
        const v = onset[b];
        if (v === 0) continue;
        h[Math.floor(((b % period) / period) * NB) % NB] += v;
        sum += v;
      }
      let max = 0;
      let maxI = 0;
      for (let i = 0; i < NB; i++) {
        if (h[i] > max) {
          max = h[i];
          maxI = i;
        }
      }
      return { score: sum > 0 ? max / (sum / NB) : 0, phase: (maxI + 0.5) / NB, period };
    }

    let best = { score: -1, bpm: 120 };
    for (let bpm = 86; bpm <= 175; bpm += 0.1) {
      const r = score(bpm);
      if (r.score > best.score) best = { ...r, bpm };
    }
    const c = best.bpm;
    for (let bpm = c - 0.15; bpm <= c + 0.15; bpm += 0.01) {
      const r = score(bpm);
      if (r.score > best.score) best = { ...r, bpm };
    }
    // Ganzzahlige BPM sind sehr häufig: bevorzugen, wenn kaum schlechter
    const rounded = Math.round(best.bpm);
    if (Math.abs(rounded - best.bpm) < 0.08) {
      const r = score(rounded);
      if (r.score >= best.score * 0.97) best = { ...r, bpm: rounded };
    }
    const beatSec = 60 / best.bpm;
    let firstBeat = (best.phase * best.period) / rate - 0.5 / rate;
    firstBeat = ((firstBeat % beatSec) + beatSec) % beatSec;
    return { bpm: Math.round(best.bpm * 100) / 100, firstBeat };
  }

  return { analyzeBuffer, BIN_RATE };
})();
