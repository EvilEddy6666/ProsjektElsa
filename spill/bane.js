// Banen: senterlinje, bredde, nærmeste punkt og Lysglimt-plassering. Ingen three.js her.
const Bane = (() => {
  const P = BANE_PUNKTER.map(p => ({ x: p[0], z: p[1] }));
  const N = P.length, HALV = 8.5; // halv isbredde i meter
  let s = 0;
  P.forEach((p, i) => {
    const f = P[(i - 1 + N) % N], n = P[(i + 1) % N];
    const dx = n.x - f.x, dz = n.z - f.z, l = Math.hypot(dx, dz);
    p.tx = dx / l; p.tz = dz / l;         // retning
    p.nx = p.tz; p.nz = -p.tx;            // venstre for kjøreretningen
    p.s = s; s += Math.hypot(n.x - p.x, n.z - p.z);
  });
  const LENGDE = s;
  P.forEach((p, i) => {
    const f = P[(i - 1 + N) % N], n = P[(i + 1) % N];
    p.k = (f.tx * n.tz - f.tz * n.tx) / (2 * LENGDE / N); // krumning, + = høyre
    p.k = -p.k;                                           // + = venstre
  });
  // Nærmeste punkt på senterlinjen. hint = forrige indeks.
  function finn(x, z, hint = -1, ut = {}) {
    let best = 1e9, bi = 0;
    const a = hint < 0 ? 0 : hint - 12, b = hint < 0 ? N : hint + 13;
    for (let j = a; j < b; j++) {
      const i = (j + N) % N, p = P[i], d = (p.x - x) ** 2 + (p.z - z) ** 2;
      if (d < best) { best = d; bi = i; }
    }
    if (hint >= 0 && best > 1600) return finn(x, z, -1, ut);
    const p = P[bi], dx = x - p.x, dz = z - p.z, along = dx * p.tx + dz * p.tz;
    ut.i = bi;
    ut.s = (p.s + along + LENGDE) % LENGDE;
    const q = P[(bi + (along >= 0 ? 1 : N - 1)) % N], t = Math.min(1, Math.abs(along) / 8);
    let nx = p.nx * (1 - t) + q.nx * t, nz = p.nz * (1 - t) + q.nz * t; const l = Math.hypot(nx, nz);
    nx /= l; nz /= l;
    const cx = p.x + (q.x - p.x) * t, cz = p.z + (q.z - p.z) * t;
    ut.d = (x - cx) * nx + (z - cz) * nz; // avstand fra midten, + = venstre
    ut.nx = nx; ut.nz = nz; ut.tx = -nz; ut.tz = nx; ut.k = p.k;
    return ut;
  }
  function punkt(s, d = 0) {
    s = ((s % LENGDE) + LENGDE) % LENGDE;
    const f = s / LENGDE * N, i = Math.floor(f) % N, t = f - Math.floor(f), a = P[i], b = P[(i + 1) % N];
    const m = (u, v) => u + (v - u) * t;
    let tx = m(a.tx, b.tx), tz = m(a.tz, b.tz); const l = Math.hypot(tx, tz); tx /= l; tz /= l;
    return { x: m(a.x, b.x) + tz * d, z: m(a.z, b.z) - tx * d, tx, tz, nx: tz, nz: -tx, k: m(a.k, b.k) };
  }
  // Lysglimt: på yttersporet i svingene, der man må tørre å legge bilen bredt.
  const LYSGLIMT = [];
  const glatt = P.map((_, i) => { let q = 0; for (let j = -4; j <= 4; j++) q += P[(i + j + N) % N].k; return q / 9; });
  for (let i = 4, sist = -99; i < N - 4; i++) {
    const k = glatt[i];
    if (Math.abs(k) > .011 && Math.abs(k) >= Math.abs(glatt[i - 1]) && Math.abs(k) >= Math.abs(glatt[(i + 1) % N]) && P[i].s - sist > 60 && P[i].s > 60) {
      const ute = -Math.sign(k) * 4.6;
      [-14, 0, 14].forEach(o => LYSGLIMT.push({ s: P[i].s + o, ...punkt(P[i].s + o, o ? ute * .6 : ute) }));
      sist = P[i].s;
    }
  }
  return { P, N, HALV, LENGDE, finn, punkt, LYSGLIMT };
})();
if (typeof module !== 'undefined') module.exports = Bane;
