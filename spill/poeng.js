// Poeng: driftvinkel x fart, med kombo som vokser så lenge sleppet holdes.
const Poeng = (() => {
  const ny = () => ({ sum: 0, bank: 0, tid: 0, pause: 0, kombo: 1, lengst: 0, storst: 0, vinkel: 0, lys: 0, krasj: 0, boost: 0, hendelser: [] });
  const ORD = [[1500, 'Fin sladd'], [4000, 'Bredside!'], [8000, 'Rå bredside!'], [15000, 'Isdronning!']];
  function bank(p, b) {
    if (p.bank < 150) { p.bank = 0; p.tid = 0; p.kombo = 1; return; }
    const v = Math.round(p.bank * p.kombo / 10) * 10; p.sum += v;
    if (v > p.storst) p.storst = v;
    let o = ''; for (const [g, t] of ORD) if (v >= g) o = t;
    p.hendelser.push({ type: 'bank', v, o }); p.bank = 0; p.tid = 0; p.kombo = 1;
  }
  function steg(p, b, dt) {
    const ganger = p.boost > 0 ? 3 : 1; p.boost = Math.max(0, p.boost - dt); // snømannen gir 3x
    const g = Math.abs(b.vinkel) * 57.3, drift = g > 11 && g < 115 && b.fart > 6.5 && !b.bak;
    if (b.treff > 3.2) {
      p.krasj++; if (p.bank > 150) p.hendelser.push({ type: 'tapt', v: Math.round(p.bank * p.kombo) });
      p.bank = 0; p.tid = 0; p.kombo = 1; p.pause = 0; p.hendelser.push({ type: 'krasj', v: b.treff }); return;
    }
    if (drift) {
      p.pause = 0; p.tid += dt; p.vinkel = Math.max(p.vinkel, Math.min(g, 90));
      const kant = 1 + .6 * Math.min(1.3, Math.max(0, (Math.abs(b.d) - 4) / 4)); // nær snøkanten gir mer
      p.bank += Math.min(g, 60) * b.fart * dt * .62 * kant * (b.ute ? .4 : 1) * ganger;
      p.lengst = Math.max(p.lengst, p.tid);
      const k = Math.min(5, 1 + Math.floor(p.tid / 2.2)); if (k > p.kombo) { p.kombo = k; p.hendelser.push({ type: 'kombo', v: k }); }
    } else if (p.bank > 0) { p.pause += dt; if (p.pause > .85) bank(p, b); }
  }
  return { ny, steg, bank };
})();
if (typeof module !== 'undefined') module.exports = Poeng;
