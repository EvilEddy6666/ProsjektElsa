// Banene: senterlinje, bredde, nærmeste punkt og Lysglimt-plassering. Ingen three.js her.
// Bane.velg('is' | 'jul') bytter bane. Resten av spillet leser alltid fra Bane.
const Bane = (() => {
  const HALV = 8.5; // halv isbredde i meter
  // Avrundet mangekant: hjørner [x, opp, radius]. Gir punkter med ca. 8 m mellom, myket i overgangene.
  function rund(V, sk, start) {
    const n = V.length, ut = [], legg = (x, y) => ut.push([x * sk, -y * sk]);
    V.forEach(([x, y, r], i) => {
      const a = V[(i + n - 1) % n], b = V[(i + 1) % n], la = Math.hypot(a[0] - x, a[1] - y), lb = Math.hypot(b[0] - x, b[1] - y), ux = (a[0] - x) / la, uy = (a[1] - y) / la, vx = (b[0] - x) / lb, vy = (b[1] - y) / lb;
      const halv = Math.acos(ux * vx + uy * vy) / 2, t = r / Math.tan(halv), m = Math.hypot(ux + vx, uy + vy), cx = x + (ux + vx) / m * r / Math.sin(halv), cy = y + (uy + vy) / m * r / Math.sin(halv);
      const a0 = Math.atan2(y + uy * t - cy, x + ux * t - cx), a1 = Math.atan2(y + vy * t - cy, x + vx * t - cx), d = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0));
      for (let j = 0; j <= 16; j++) legg(cx + Math.cos(a0 + d * j / 16) * r, cy + Math.sin(a0 + d * j / 16) * r);
    });
    return jevn(ut, start);
  }
  // jevne steg på ca. 8 m fra et valgt startpunkt, og myk overgang inn og ut av svingene
  function jevn(ut, start, myk = 3) {
    const L = [0]; ut.forEach((p, i) => { const q = ut[(i + 1) % ut.length]; L.push(L[i] + Math.hypot(q[0] - p[0], q[1] - p[1])); });
    const tot = L[ut.length], N = Math.round(tot / 8), st = start(L), P = [];
    for (let k = 0; k < N; k++) { const s = (st + k / N * tot) % tot; let i = 0; while (L[i + 1] < s) i++; const p = ut[i], q = ut[(i + 1) % ut.length], f = (s - L[i]) / (L[i + 1] - L[i] || 1); P.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]); }
    let Q = P; for (let o = 0; o < myk; o++) Q = Q.map((p, i) => { const a = Q[(i + N - 1) % N], b = Q[(i + 1) % N]; return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4]; });
    return Q;
  }
  // Julebanen: omrisset av et juletre. Hjørnene er for høyre halvdel, og speiles.
  function juletre() {
    const H = [[37, -276, 24], [37, -206, 26], [238, -206, 26], [80, -62, 24], [208, -62, 24], [54, 78, 22], [166, 78, 22]];
    return rund([...H, [0, 268, 32], ...H.map(([x, y, r]) => [-x, y, r]).reverse()], 1.15, L => L[33] + 14);
  }
  // Santas Workshop: en julestjerne med fem tagger. Krappe spisser, slake innersvinger.
  function stjerne() {
    const V = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + Math.PI / 5 + i * Math.PI / 5, r = i % 2 ? 128 : 262; V.push([Math.cos(a) * r, -Math.sin(a) * r, i % 2 ? 46 : 21]); }
    return rund(V.reverse(), 1, L => L[8] + (L[17] - L[8]) * .45);
  }
  // Isgrotta: en myk, buktende sløyfe uten rette strekker.
  function grotte() {
    const ut = []; for (let i = 0; i < 400; i++) { const a = i / 400 * Math.PI * 2, r = 172 + 50 * Math.sin(2 * a + .6) + 40 * Math.sin(3 * a + 2.1) + 26 * Math.sin(5 * a + .3) + 11 * Math.sin(8 * a + 1); ut.push([Math.sin(a) * r, Math.cos(a) * r * .88]); }
    return jevn(ut, () => 30, 1);
  }
  // Isplassen: en rolig slynge som går tvers over en stor, åpen isflate.
  const PLASS = { x: 0, z: 0, r: 78 };
  function plass() {
    const ut = []; for (let i = 0; i < 400; i++) { const a = i / 400 * Math.PI * 2, r = 118 + 26 * Math.sin(2 * a) + 30 * Math.sin(3 * a + .5); ut.push([Math.sin(a) * r, Math.cos(a) * r * 1.05]); }
    const Q = jevn(ut, () => 0, 1), [x0, z0] = Q[0]; return Q.map(([x, z]) => [x - x0, z - z0]); // start midt på isflata
  }
  function bygg(punkter) {
  const P = punkter.map(p => ({ x: p[0], z: p[1] }));
  const N = P.length;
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
  return { P, N, LENGDE, finn, punkt, LYSGLIMT };
  }
  // tema styrer utseendet. aapen = det finnes is utenfor selve slynga, og snøen kan kjøres i.
  const DEF = { is: { p: () => BANE_PUNKTER, tema: 'is' }, jul: { p: juletre, tema: 'jul' }, verksted: { p: stjerne, tema: 'bord' }, grotte: { p: grotte, tema: 'grotte' }, plass: { p: plass, tema: 'is', aapen: PLASS } };
  const alle = {}, B = { HALV, id: '', DEF, form: id => alle[id] ||= bygg(DEF[id].p()), velg(id) { const d = DEF[id]; alle[id] ||= bygg(d.p()); Object.assign(B, alle[id], { id, tema: d.tema, inne: d.tema === 'grotte' || d.tema === 'bord', aapen: d.aapen || null }); } };
  B.velg('is'); return B;
})();
if (typeof module !== 'undefined') module.exports = Bane;
