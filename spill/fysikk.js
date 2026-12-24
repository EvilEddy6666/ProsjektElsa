// Kjørefysikk på is. Sykkelmodell med bakhjulstrekk og egen styrehjelp for drift.
// Bilen er { x, z, yaw, vx, vz, r }. yaw øker mot venstre. Fram = (sin yaw, cos yaw).
const Fysikk = (() => {
  const T = {
    a: 1.42, b: 1.55,      // tyngdepunkt til for- og bakaksel, m
    muF: 10.1, muR: 8.4,    // sidegrep foran og bak, m/s2
    B: 7.5, C: 1.5,        // dekk-kurve
    motor: 7.6, vmax: 38,  // aksel m/s2, toppfart m/s
    brems: 8.5, luft: .0011, rull: .16,
    treg: 1.75,            // treghet om loddaksen / masse
    styr: .48, hjelp: .86, // rattutslag, og hvor mye forhjulene følger fartsretningen
    demp: .75,
    g0: .15, g1: .84, g2: .06, g3: .32, gf: 6, // driftgrense i radianer: uten ratt, tillegg med fullt ratt inn, fratrekk ved kontra, tillegg med håndbrekk, treghet
    gk: 1.4, gg: .7,       // kurve på rattet i sladd, og hvor mye av vinkelen som blir igjen uten gass
    snu: 3.1, snuF: 8,     // smultring: svingfart i rad/s, og farten den slipper ved, m/s
    sikt: .14, ro: 1.5, inn: 2.6, vekt: .4, // hvor langt fram vernet ser (s), ro når rattet slippes, hjelp inn i sladd, og hvor mye bakenden letter når man slipper gassen eller bremser
  };
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const ny = () => ({ x: 0, z: 0, yaw: 0, vx: 0, vz: 0, r: 0, styr: 0, gass: 0, brems: 0, hb: 0, slip: 0, vinkel: 0, fart: 0, rpm: .15, spinn: 0, gear: 1, treff: 0, gr: .82, snu: 0, sno: 0, i: -1, s: 0, d: 0, ute: false });
  const q = {};
  function steg(b, inn, dt, Bane) {
    const si = Math.sin(b.yaw), co = Math.cos(b.yaw);
    let vf = b.vx * si + b.vz * co, vl = b.vx * co - b.vz * si;
    const fart = Math.hypot(vf, vl), rull = Math.max(Math.abs(vf), 2.5);
    // myke pedaler og ratt
    b.gass += (inn.gass - b.gass) * Math.min(1, dt * 7);
    b.hb += ((inn.hb ? 1 : 0) - b.hb) * Math.min(1, dt * 14);
    b.brems += (inn.brems - b.brems) * Math.min(1, dt * 10);
    const tak = T.styr * (1 - .38 * clamp(fart / T.vmax, 0, 1));
    const fram = vf > 1.5 ? clamp((fart - 2) / 5, 0, 1) : 0;
    const bF = Math.atan2(vl + T.a * b.r, rull), bR = Math.atan2(vl - T.b * b.r, rull);
    const mal = clamp(inn.styr * tak + bF * T.hjelp * fram, -.82, .82);
    b.styr += clamp(mal - b.styr, -dt * 5.5, dt * 5.5);
    // krefter
    const sng = Math.sin(b.styr), csg = Math.cos(b.styr), lav = clamp(fart / 3, 0, 1);
    const Fyf = -T.muF * .52 * Math.sin(T.C * Math.atan(T.B * (bF - b.styr))) * lav;
    let Fx = 0;
    const bakover = inn.brems > .1 && vf < 1.2 && inn.gass < .1;
    if (bakover) Fx = vf > -7 ? -3.2 * b.brems : 0;
    else Fx = b.gass * T.motor * clamp(1.12 - (fart / T.vmax) ** 2, 0, 1) * (1 - b.hb * .8);
    const grepR = T.muR * .48 * 1.12;
    // Hjulspinn tar sidegrep: det er dette som lar gassen styre bredsida.
    const last = clamp(Math.abs(Fx) / (grepR * 1.75), 0, .93);
    let capR = T.muR * .52 * Math.sqrt(1 - last * last * .86);
    capR *= (1 - .62 * b.hb) * (1 - T.vekt * clamp(-(b.a || 0) / 6, 0, 1) * lav);
    const Fyr = -capR * Math.sin(T.C * Math.atan(T.B * .9 * bR)) * lav;
    let Fbr = 0;
    if (!bakover) Fbr = b.brems * T.brems * .8;
    Fbr += b.hb * 2.6;
    const brF = Math.min(Math.abs(vf) / dt, Fbr) * Math.sign(vf);
    let af = Fx * (1 - .6 * b.snu) - Fyf * sng - brF - vf * fart * T.luft - clamp(vf, -1, 1) * T.rull;
    let al = Fyr + Fyf * csg;
    let ar = (T.a * Fyf * csg - T.b * Fyr) / T.treg - b.r * (T.demp + T.ro * (1 - Math.min(1, Math.abs(inn.styr) * 2)));
    // Vern mot snurr: først når vinkelen er stor, og svakere med håndbrekk.
    const vinkel = fart > 2 ? Math.atan2(vl, Math.abs(vf) < .01 ? .01 : vf) : 0;
    // Grensa følger rattet: hold inn i svingen for bred sladd, slipp for å rette opp, kontra for å vende.
    const inn_i = clamp(-Math.sign(vinkel) * inn.styr, -1, 1), gm = (T.g0 + (inn_i > 0 ? T.g1 * inn_i ** T.gk : T.g2 * inn_i)) * (T.gg + (1 - T.gg) * b.gass) + T.g3 * b.hb;
    b.gr += (gm - b.gr) * Math.min(1, dt * (gm > b.gr ? T.gf * 3 : T.gf)); // slipper fram fort, strammer inn rolig
    if (vf > 0 || Math.abs(vinkel) < 2) {
      const ut = Math.sign(vinkel) * ((al * vf - af * vl) / (fart * fart + 1) - b.r), over = Math.abs(vinkel) + T.sikt * clamp(ut, 0, 3) - b.gr; // sikt: ser hvor sladden er på vei
      if (over > 0 && fart > 4) ar += Math.sign(vinkel) * Math.min(over * 16, 16) * (1 - .55 * b.hb) - b.r * 1.6 * Math.min(1, over * 3);
    }
    // Smultring: fullt ratt og full gass i lav fart holder bakhjulene i spinn, så bilen snurrer rundt nesen.
    const vilSnu = !bakover && inn.gass > .8 && Math.abs(inn.styr) > .9 && fart < T.snuF && !b.ute; // ikke i snøkanten, der skal man ut
    b.snu += ((vilSnu ? 1 : 0) - b.snu) * Math.min(1, dt * (vilSnu ? 3.5 : 5));
    // Rattet hjelper bakenden løs, til den er nesten så bred som rattet ber om.
    if (vf > 6) ar += Math.sign(inn.styr) * Math.max(0, Math.abs(inn.styr) - .4) * T.inn * Math.max(b.gass, b.brems) * clamp(1.25 - Math.abs(vinkel) / Math.max(b.gr, .3), 0, 1);
    // Ved svært lav fart: rull som en vanlig bil
    if (fart < 4) { const w = 1 - fart / 4; ar += ((vf * Math.tan(b.styr) / (T.a + T.b)) - b.r) * 12 * w; al -= vl * 6 * w; }
    if (b.snu > .01) ar += (Math.sign(inn.styr) * T.snu - b.r) * 7 * b.snu;
    // Drift skal bære fart: gi igjen litt av det sida spiser når man står på gassen.
    const sd = clamp(Math.abs(vinkel) * 1.6, 0, 1) * b.gass * clamp((29 - fart) / 4, 0, 1);
    const ax = af * si + al * co, az = af * co - al * si;
    b.vx += (ax + b.vx / (fart + .1) * sd * 1.7) * dt; b.vz += (az + b.vz / (fart + .1) * sd * 1.7) * dt;
    b.r = clamp(b.r + ar * dt, -3.4, 3.4);
    b.yaw += b.r * dt; b.x += b.vx * dt; b.z += b.vz * dt;
    // snøkant
    b.treff = 0;
    Bane.finn(b.x, b.z, b.i, q); b.i = q.i; b.s = q.s; b.d = q.d;
    const kant = Bane.HALV - 1.05, side = Math.sign(q.d); let over = Math.abs(q.d) - kant;
    if (Bane.aapen) { // åpen isflate: snøen bremser og gir feste, men stopper deg ikke
      const A = Bane.aapen; over = Math.min(over, Math.hypot(b.x - A.x, b.z - A.z) - A.r); b.sno = clamp(over / 2.5, 0, 1);
      if (over > 0) { const br = 1 - Math.min(.9, dt * (.1 + .28 * b.sno)); b.vx *= br; b.vz *= br; b.r *= 1 - Math.min(.9, dt * 1.2 * b.sno); }
      const ru = Math.hypot(b.x, b.z + 115) - 285; if (ru > 0) { const k = Math.min(1, ru / 25), ux = b.x / (ru + 285), uz = (b.z + 115) / (ru + 285); b.vx -= ux * k * 30 * dt; b.vz -= uz * k * 30 * dt; const br = 1 - Math.min(.9, dt * 2 * k); b.vx *= br; b.vz *= br; }
      b.ute = over > 0; over = 0;
    } else b.ute = over > 0;
    if (over > 0) {
      const vn = (b.vx * q.nx + b.vz * q.nz) * side, m = clamp(over / 1.5, 0, 1);
      const br = 1 - Math.min(.9, dt * (.5 + 1.5 * m)); b.vx *= br; b.vz *= br;
      b.vx -= q.nx * side * m * 26 * dt; b.vz -= q.nz * side * m * 26 * dt;
      if (over > 1.4 && vn > 0) {
        b.treff = vn; b.vx -= q.nx * side * vn * 1.25; b.vz -= q.nz * side * vn * 1.25;
        const g = 1 - Math.min(.35, vn * .035); b.vx *= g; b.vz *= g; b.r *= .6;
        const o = over - 1.4; b.x -= q.nx * side * o; b.z -= q.nz * side * o;
      }
    }
    // avledede verdier til bilde, lyd og poeng
    b.fart = Math.hypot(b.vx, b.vz); b.vinkel = vinkel;
    b.slip = clamp((Math.abs(vinkel) - .06) / .6, 0, 1) * clamp(b.fart / 6, 0, 1);
    b.spinn = clamp(b.gass * (1 - b.fart / 34) + b.slip * b.gass * .7, 0, 1);
    b.gear = b.fart < 9 ? 1 : b.fart < 17 ? 2 : b.fart < 26 ? 3 : 4;
    const gr = [0, 9, 17, 26, 39], lo = b.gear > 1 ? gr[b.gear - 1] * .55 : 0;
    const rp = clamp(.16 + .8 * (b.fart - lo) / (gr[b.gear] - lo) + b.spinn * .28, .14, 1);
    b.rpm += (rp - b.rpm) * Math.min(1, dt * 6);
    b.a = af; b.al = al; b.bak = vf < -.5;
  }
  // Robotfører: kjører bak menyen og i testene.
  const pt = {};
  function robot(b, Bane, mot = 1) {
    const s = b.s, fram = 9 + b.fart * .75, p = Bane.punkt(s + fram, 0);
    let km = 0; for (let j = 0; j < 9; j++) { const k = Math.abs(Bane.punkt(s + 4 + j * b.fart * .3).k) * (1 - j * .05); if (k > km) km = k; }
    const vs = Math.min(36, Math.sqrt(7.4 * mot / Math.max(km, .002)));
    const kn = Bane.punkt(s + b.fart * .9).k;
    const mx = p.x - p.nx * 0 + p.nx * Math.sign(kn) * Math.min(2.5, Math.abs(kn) * 110), mz = p.z + p.nz * Math.sign(kn) * Math.min(2.5, Math.abs(kn) * 110);
    const onsk = Math.atan2(mx - b.x, mz - b.z), har = b.fart > 2 ? Math.atan2(b.vx, b.vz) : b.yaw;
    const w = v => Math.atan2(Math.sin(v), Math.cos(v));
    const e = w(onsk - har), vil = Math.abs(kn) > .012 ? -Math.sign(kn) * .42 : 0; // ønsket driftvinkel (vl motsatt av svingen)
    let st = e * 3.2 + (b.vinkel - vil) * (vil ? .9 : .4) - b.r * .12;
    pt.styr = clamp(st, -1, 1);
    pt.gass = b.fart < vs ? clamp((vs - b.fart) * .5 + (b.slip > .3 ? .45 : .2), 0, 1) : (b.slip > .3 ? .3 : 0);
    pt.brems = b.fart > vs + 2.5 ? clamp((b.fart - vs - 2) * .2, 0, 1) : 0;
    pt.hb = vil !== 0 && Math.abs(b.vinkel) < .16 && b.fart > 14 && Math.abs(kn) > .018;
    return pt;
  }
  return { T, ny, steg, robot, clamp };
})();
if (typeof module !== 'undefined') module.exports = Fysikk;
