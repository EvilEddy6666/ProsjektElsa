// Boost-snømannen: står i ytterkanten av en sving på hver bane. Treff den med bakdelen av bilen og få 3x poeng i 10 sekunder.
const Snomann = (() => {
  const TID = 10, GANGER = 3, STR = 1.3; // sekunder, poengfaktor, størrelse
  // Helt inntil snøkanten i yttersving. Dit når bare rumpa når bilen ligger bredt.
  const HVOR = { is: [3, 8], jul: [4, 14], verksted: [3, 4], grotte: [1, 6], plass: [1, 0] }; // hvilken sving, og meter etter midten av den
  function plass() { if (Bane.aapen) { const A = Bane.aapen, a = 2.4, x = A.x + Math.sin(a) * (A.r - 9), z = A.z + Math.cos(a) * (A.r - 9); return { s: 0, ute: 1, x, z, tx: Math.cos(a), tz: -Math.sin(a), nx: Math.sin(a), nz: Math.cos(a), k: 0 }; } const [i, o] = HVOR[Bane.id], l = Bane.LYSGLIMT.filter((_, j) => j % 3 === 1)[i], s = l.s + o, ute = Bane.punkt(l.s).k > 0 ? -1 : 1; return { s, ute, ...Bane.punkt(s, ute * (Bane.HALV + .05)) }; }
  // Gir 'bak' når hekken tar snømannen i en sladd, 'feil' når fronten eller en bil uten sladd kommer borti, ellers ''.
  function treff(n, b, dt) {
    if (n.tatt) return ''; const dx = n.x - b.x, dz = n.z - b.z; if (dx * dx + dz * dz > 36) { n.sperre = 0; return ''; }
    const si = Math.sin(b.yaw), co = Math.cos(b.yaw), lx = Math.abs(dx * co - dz * si), lz = dx * si + dz * co, R = .62 * STR + .1, kx = Math.max(0, lx - .88), kz = Math.max(0, Math.abs(lz) - 2.4), naer = kx * kx + kz * kz < R * R, sladd = Math.abs(b.vinkel) > .25 && b.fart > 5;
    if (n.sperre > 0) { if (!naer) n.sperre -= dt; return ''; }
    if (!naer) return ''; if (sladd && lz < -.35) return 'bak';
    if (sladd) return ''; // resten av bilen er borti: vent og se om hekken følger etter
    n.sperre = .8; n.vingle = 1; return 'feil';
  }
  function lag(scene) {
    const p = plass(), s0 = p.s, c = Bane.punkt(s0 - 22);
    const g = new THREE.Group(), ku = new THREE.SphereGeometry(1, 16, 12), kj = new THREE.ConeGeometry(1, 1, 10), sy = new THREE.CylinderGeometry(1, 1, 1, 14), sn = 0xf6faff, sv = 0x16181c, gul = 0xf9a800, mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75 });
    mat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*.22;'); };
    let kropp = new THREE.Mesh(Jul.samle([[ku, sn, 0, .5, 0, .62, .56, .62], [ku, sn, 0, 1.28, 0, .45, .43, .45], [ku, sv, 0, 1.45, .42, .05], [ku, sv, 0, 1.23, .45, .05], [ku, sv, 0, 1.05, .4, .05],
      [sy, 0x5a3b26, .68, 1.5, 0, .025, .9, .025, 0, 0, -1], [sy, 0x5a3b26, -.68, 1.5, 0, .025, .9, .025, 0, 0, 1]]), mat);
    let hode = new THREE.Mesh(Jul.samle([[ku, sn, 0, 0, 0, .32], [kj, 0xff8a1f, 0, 0, .46, .06, .34, .06, Math.PI / 2], [ku, sv, .12, .1, .28, .045], [ku, sv, -.12, .1, .28, .045], ...[-2, -1, 0, 1, 2].map(i => [ku, sv, i * .06, -.13 + i * i * .012, .29, .022]),
      [new THREE.TorusGeometry(.3, .09, 6, 16), gul, 0, -.27, 0, 1, 1, 1, Math.PI / 2], [ku, gul, .2, -.45, .26, .08, .22, .05], [sy, sv, 0, .24, 0, .42, .04, .42], [sy, sv, 0, .45, 0, .26, .42, .26], [sy, gul, 0, .31, 0, .27, .08, .27]]), mat);
    let hjem = 1.87, skala = STR, merkeY = 3.35;
    if (Bane.id === 'verksted' && typeof Ekstra !== 'undefined') { const s = Ekstra.soldat(); hode = s.getObjectByName('hode'); kropp = s.children.find(m => m !== hode); hjem = hode.position.y; skala = 1.12; merkeY = 3.9; } // tinnsoldaten vokter verkstedet
    for (const m of [kropp, hode]) { m.castShadow = true; g.add(m); }
    // «3×» som svever over hodet, og en isblå ring på bakken
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const q = cv.getContext('2d'), r = q.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, 'rgba(120,200,255,.85)'); r.addColorStop(.5, 'rgba(90,170,255,.35)'); r.addColorStop(1, 'rgba(90,170,255,0)'); q.fillStyle = r; q.fillRect(0, 0, 256, 256);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; const skriv = () => { q.font = "italic 900 132px 'Barlow Condensed', sans-serif"; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineJoin = 'round'; q.lineWidth = 16; q.strokeStyle = '#0b1a30'; q.strokeText(GANGER + '×', 124, 134); q.fillStyle = '#fff'; q.fillText(GANGER + '×', 124, 134); tex.needsUpdate = true; };
    (document.fonts?.load("italic 900 132px 'Barlow Condensed'") || Promise.resolve()).then(skriv, skriv);
    const merke = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false })); merke.scale.setScalar(1.9); g.add(merke);
    const ring = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x8fd0ff, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); ring.position.y = .06; g.add(ring);
    g.position.set(p.x, 0, p.z); g.rotation.y = Math.atan2(c.x - p.x, c.z - p.z); g.scale.setScalar(skala); scene.add(g);
    const v = new THREE.Vector3(), n = { x: p.x, z: p.z, s: s0, ute: p.ute, tatt: false, sperre: 0, vingle: 0, t: 0 };
    return Object.assign(n, {
      sjekk: (b, dt) => treff(n, b, dt),
      smell(vx, vz) { n.tatt = true; n.t = 0; kropp.visible = merke.visible = ring.visible = false; v.set(vx * .55, 7.5, vz * .55); },
      nullstill() { n.tatt = false; n.sperre = n.vingle = 0; g.visible = kropp.visible = merke.visible = ring.visible = hode.visible = true; hode.position.set(0, hjem, 0); hode.rotation.set(0, 0, 0); },
      oppdater(t, dt) {
        if (n.tatt) { // hodet flyr av gårde med hatten på
          if (!hode.visible) return; n.t += dt; v.y -= 11 * dt; const a = -g.rotation.y, c2 = Math.cos(a), s2 = Math.sin(a); hode.position.x += (v.x * c2 + v.z * s2) * dt / skala; hode.position.z += (-v.x * s2 + v.z * c2) * dt / skala; hode.position.y += v.y * dt / skala; hode.rotation.x += dt * 9; hode.rotation.z += dt * 5;
          if (hode.position.y < .3) { hode.position.y = .3; v.y *= -.45; v.x *= .7; v.z *= .7; } if (n.t > 4) hode.visible = false; return;
        }
        n.vingle = Math.max(0, n.vingle - dt); g.rotation.z = Math.sin(n.vingle * 22) * .2 * n.vingle; merke.position.y = merkeY + Math.sin(t * 3) * .1; const k = t * .7 % 1; ring.scale.setScalar(.8 + k * 1.1); ring.material.opacity = (1 - k) * .8;
      }
    });
  }

  // Frostrammen rundt skjermen: rim som vokser inn fra kantene, iskrystaller og istapper øverst.
  function frost(w, h) {
    const f = Math.min(1, 900 / Math.max(w, h)), W = Math.round(w * f), H = Math.round(h * f), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), im = g.createImageData(W, H), m = Math.min(W, H), R = Math.random;
    const hs = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }, st = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (hs(i, j) * (1 - u) + hs(i + 1, j) * u) * (1 - v) + (hs(i, j + 1) * (1 - u) + hs(i + 1, j + 1) * u) * v; };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const ex = Math.min(x, W - x) / m, ey = Math.min(y, H - y) / m, d = Math.min(ex, ey) - .05 * Math.exp(-(ex + ey) * 9); if (d > .2) continue;
      const n = st(x * .02, y * .02) * .55 + st(x * .07, y * .07) * .3 + st(x * .25, y * .25) * .15, a = Math.max(0, Math.min(1, (.035 + n * .11 - d) / .06)), k = .75 + .25 * hs(x, y), i = (y * W + x) * 4; im.data[i] = 214 * k + 30; im.data[i + 1] = 232 * k + 22; im.data[i + 2] = 255; im.data[i + 3] = 235 * a * a * (3 - 2 * a) * (.72 + .28 * n);
    }
    g.putImageData(im, 0, 0); g.lineCap = 'round';
    const gren = (x, y, a, l, b, dyp) => { const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; g.lineWidth = b; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); if (dyp) for (let i = 1; i < 6; i++) { const q = i / 6, r = l * .42 * (1 - q * .7); for (const s of [-1, 1]) gren(x + (x2 - x) * q, y + (y2 - y) * q, a + s * 1.05, r, b * .6, dyp - 1); } };
    const n = Math.round((W + H) / m * 13); for (let i = 0; i < n; i++) { const u = R() * 2 * (W + H), side = u < W ? 0 : u < W + H ? 1 : u < 2 * W + H ? 2 : 3, x = side === 0 ? u : side === 1 ? W : side === 2 ? u - W - H : 0, y = side === 0 ? 0 : side === 1 ? u - W : side === 2 ? H : u - 2 * W - H, a = [1, 2, 3, 0][side] * Math.PI / 2 + (R() - .5) * 1.1; g.strokeStyle = `rgba(240,249,255,${.35 + R() * .45})`; gren(x, y, a, m * (.07 + R() * .11), m * .0045, 2); }
    for (let x = 0; x < W;) { const b = m * (.014 + R() * .026), l = m * (.03 + R() ** 2 * .13), q = g.createLinearGradient(x, 0, x + b, 0); q.addColorStop(0, 'rgba(150,200,240,.85)'); q.addColorStop(.35, 'rgba(255,255,255,.95)'); q.addColorStop(1, 'rgba(120,180,230,.8)'); g.fillStyle = q; g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + b * .35, l * .5, x + b * .5, l); g.quadraticCurveTo(x + b * .65, l * .5, x + b, 0); g.fill(); x += b * (1 + R() * 1.6); }
    return c;
  }
  return { TID, GANGER, plass, treff, lag, frost };
})();
if (typeof module !== 'undefined') module.exports = Snomann;
