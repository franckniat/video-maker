// Musique d'ambiance et effets sonores fabriqués par le code : libres de droits, rien à acheter.
// Styles : « calme » (piano doux), « energie » (avec batterie légère), « aucune ».
const SR = 44100;

const note = (demiTons) => 220 * Math.pow(2, demiTons / 12); // 0 = la3
// progression la mineur → fa → do → sol (Am F C G)
const ACCORDS = [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]];

const pseudoAleatoire = (graine) => { let s = graine >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };

export const musique = (duree, { style = "calme", bpm, graine = 7, voixActive } = {}) => {
  const n = Math.ceil(duree * SR), x = new Float32Array(n);
  if (style === "aucune") return { x, sr: SR };
  const tempo = bpm ?? (style === "energie" ? 104 : 86);
  const temps = 60 / tempo, mesure = temps * 4;
  const rnd = pseudoAleatoire(graine);
  const motif = [0, 1, 2, 1, 2, 0, 1, 2].map((v) => (rnd() > 0.8 ? (v + 1) % 3 : v));
  for (let m = 0; m * mesure < duree; m++) {
    const acc = ACCORDS[m % 4], t0 = m * mesure;
    // nappe : 3 notes, attaque lente
    for (const dt of acc) {
      const fr = note(dt - 12);
      const a = Math.round(t0 * SR), b = Math.min(n, Math.round((t0 + mesure + 0.3) * SR));
      for (let i = a; i < b; i++) {
        const t = (i - a) / SR, env = Math.min(1, t / 0.6) * Math.min(1, (mesure + 0.3 - t) / 0.5);
        x[i] += env * 0.035 * (Math.sin(2 * Math.PI * fr * t) + 0.35 * Math.sin(2 * Math.PI * fr * 2.003 * t));
      }
    }
    // arpège pincé en croches
    for (let k = 0; k < 8; k++) {
      const fr = note(acc[motif[k]] + (k % 4 === 3 ? 12 : 0)), a = Math.round((t0 + (k * temps) / 2) * SR), l = Math.round(0.45 * SR);
      for (let i = 0; i < l && a + i < n; i++) {
        const t = i / SR, env = Math.exp(-t * 7) * Math.min(1, t / 0.004);
        x[a + i] += env * 0.05 * (Math.sin(2 * Math.PI * fr * t) + 0.25 * Math.sin(4 * Math.PI * fr * t));
      }
    }
    if (style === "energie") {
      for (let k = 0; k < 4; k++) {
        const a = Math.round((t0 + k * temps) * SR);
        if (k % 2 === 0) for (let i = 0; i < 0.2 * SR && a + i < n; i++) { const t = i / SR; x[a + i] += Math.exp(-t * 18) * 0.22 * Math.sin(2 * Math.PI * (45 + 90 * Math.exp(-t * 30)) * t); }
        const h = Math.round((t0 + k * temps + temps / 2) * SR);
        let prev = 0;
        for (let i = 0; i < 0.04 * SR && h + i < n; i++) { const w = rnd() * 2 - 1; x[h + i] += (w - prev) * 0.03 * Math.exp(-i / SR * 90); prev = w; }
      }
    }
  }
  // fondus + baisse sous la voix (sidechain doux)
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    let g = Math.min(1, t / 1.2) * Math.min(1, (duree - t) / 2.2);
    if (voixActive) g *= voixActive(t) ? 0.55 : 1;
    x[i] *= g;
  }
  return { x, sr: SR };
};

/** Woosh avant chaque changement de visuel, « pop » à l'apparition. */
export const effets = (duree, instants) => {
  const n = Math.ceil(duree * SR), x = new Float32Array(n);
  const rnd = pseudoAleatoire(3);
  for (const t of instants) {
    // woosh : bruit filtré qui monte puis redescend, centré sur le changement
    const a = Math.round((t - 0.3) * SR), l = Math.round(0.42 * SR);
    let lp = 0;
    for (let i = 0; i < l; i++) {
      if (a + i < 0 || a + i >= n) continue;
      const p = i / l, env = Math.sin(Math.PI * p) ** 2, k = 0.02 + 0.25 * p;
      lp += k * (rnd() * 2 - 1 - lp);
      x[a + i] += lp * env * 0.55;
    }
    // pop
    const b = Math.round((t + 0.08) * SR);
    for (let i = 0; i < 0.09 * SR && b + i < n; i++) { const s = i / SR; x[b + i] += Math.exp(-s * 45) * 0.18 * Math.sin(2 * Math.PI * (520 + 900 * s) * s); }
  }
  return { x, sr: SR };
};
