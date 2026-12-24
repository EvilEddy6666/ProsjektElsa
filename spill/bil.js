// Elsa: egen, lett 3D-form bygget av tverrsnitt. De godkjente bildene (v028) projiseres på formen fra
// siden, toppen, fronten og hekken, så dekoren sitter der den skal. Alle mål i bildepiksler à 3 mm.
const Bil = (() => {
  const S = .003, X0 = 804, Y0 = 480;                      // midt mellom akslene, bakken
  const lz = X => (X0 - X) * S, ly = Y => (Y0 - Y) * S;
  const tab = (t, x) => { if (x <= t[0][0]) return t[0][1]; for (let i = 1; i < t.length; i++) if (x <= t[i][0]) { const a = t[i - 1], b = t[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return t[t.length - 1][1]; };
  const TOPP = [[56, 236], [70, 226], [95, 214], [140, 201], [185, 191], [230, 183], [275, 176], [320, 171], [365, 167], [410, 164], [455, 163], [515, 162], [545, 151], [590, 121], [635, 91], [680, 62], [715, 39], [740, 30], [770, 25], [860, 19], [950, 17], [1040, 17], [1130, 22], [1185, 28], [1220, 41], [1265, 70], [1310, 102], [1355, 137], [1385, 155], [1445, 163], [1535, 174], [1625, 187], [1660, 197], [1672, 206]];
  const HALV = [[56, 262], [75, 276], [140, 284], [230, 292], [320, 299], [455, 303], [860, 307], [1310, 306], [1400, 299], [1490, 289], [1580, 278], [1630, 266], [1655, 250], [1672, 226]];
  const BUNN = [[56, 330], [190, 388], [1420, 390], [1560, 384], [1672, 352]];
  const glatt = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

  function snitt(X) { // punkter fra bunn til midten av taket: [halvbredde, Y]
    const t = tab(TOPP, X), w = tab(HALV, X), b = tab(BUNN, X), kab = glatt(4, 40, 165 - t);
    const hylle = Math.max(t + 26, 186), rute = 275 - 63 * Math.min(1, Math.max(0, (168 - t - 10) / 128));
    const m = (h, k) => h + (k - h) * kab;
    return [[w * .93, b], [w * .985, b - 34], [w, 278], [w * .995, 226],
      [w - 10, m(hylle, 188)], [m(w - 26, 277), m(t + 14, 169)],
      [m(w - 60, (277 + rute) / 2 + 2), m(t + 8, (169 + t + 14) / 2)], [m(w - 105, rute), m(t + 4.5, t + 14)],
      [m(w * .5, rute - 18), m(t + 1.6, t + 4)], [w * .3, t + .8], [0, t]];
  }
  function kurve(p, n) { // sentripetal nok for formålet: Catmull-Rom med dempet tangent
    const ut = [];
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
      for (let j = 0; j < n; j++) {
        const t = j / n, t2 = t * t, t3 = t2 * t, r = [];
        for (let k = 0; k < 2; k++) { const m1 = (c[k] - a[k]) * .32, m2 = (d[k] - b[k]) * .32; r.push((2 * t3 - 3 * t2 + 1) * b[k] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * c[k] + (t3 - t2) * m2); }
        ut.push(r);
      }
    }
    ut.push(p[p.length - 1]); return ut;
  }
  function karosseri() {
    const X = [56, 60, 68, 82, 105, 140, 185, 230, 275, 320, 365, 410, 455, 495, 515, 530, 548, 570, 590, 612, 635, 658, 680, 700, 715, 728, 742, 770, 815, 860, 905, 950, 1000, 1040, 1085, 1130, 1165, 1190, 1208, 1225, 1245, 1265, 1288, 1310, 1332, 1355, 1370, 1385, 1410, 1445, 1490, 1535, 1580, 1610, 1635, 1652, 1664, 1672];
    const ringer = X.map(x => { const h = kurve(snitt(x), 3); return h.concat(h.slice(0, -1).reverse().map(p => [-p[0], p[1]])); });
    const n = ringer[0].length, pos = [], idx = [];
    X.forEach((x, i) => ringer[i].forEach(p => {
      // nesen og hekken buer i plan
      const u = Math.abs(p[0]) / 285, nb = (1 - glatt(56, 170, x)) * 26 * u ** 2.4, hb = glatt(1560, 1672, x) * 24 * u ** 2.6;
      pos.push(p[0] * S, ly(p[1]), lz(x + nb - hb));
    }));
    for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = a + n; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    // lokk foran og bak, egne punkter gir skarp kant
    for (const [i, snu] of [[0, 0], [X.length - 1, 1]]) {
      const s = pos.length / 3; for (let j = 0; j < n; j++) pos.push(pos[(i * n + j) * 3], pos[(i * n + j) * 3 + 1], pos[(i * n + j) * 3 + 2]);
      for (let j = 0; j < (n - 1) / 2; j++) { const a = s + j, b = s + j + 1, c = s + n - 1 - j, d = s + n - 2 - j; if (snu) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d); }
    }
    // Del etter at normalene er regnet ut. Behold frontruteramma og kutt langs vinduskarmen.
    const skall = lagGeo(pos, idx), fast = [], topp = [];
    for (let k = 0; k < idx.length; k += 3) {
      const i = Math.floor(k / (6 * (n - 1))), j = Math.floor(k / 6) % (n - 1);
      (X[i] >= 728 && X[i] < 1385 && j >= 15 && j < n - 16 ? topp : fast).push(idx[k], idx[k + 1], idx[k + 2]);
    }
    // Trekk over det nedfelte taket, sydd til de samme punktene som skjermene og bagasjelokket.
    const kant = [], a = X.indexOf(1225), b = X.indexOf(1385);
    for (let i = a; i < b; i++) kant.push(i * n + 15);
    for (let j = 15; j <= n - 16; j++) kant.push(b * n + j);
    for (let i = b - 1; i >= a; i--) kant.push(i * n + n - 16);
    const trekk = [0, ly(166), lz(1225)], felt = [];
    kant.forEach((p, i) => { trekk.push(...pos.slice(p * 3, p * 3 + 3)); if (i) felt.push(0, i + 1, i); });
    return { skall: skall.setIndex(fast.concat(topp)), tak: topp.length, trekk: lagGeo(trekk, felt) };
  }
  function lagGeo(pos, idx) { for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; // utsiden ut
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
  // plate trukket opp langs et plan-omriss (støtfangere)
  function fanger(omriss, y0, y1, inn = 0) {
    const pos = [], idx = [], o = omriss.concat(omriss.slice(0, -1).reverse().map(p => [p[0], -p[1]]));
    const vegg = (a, b, ya, yb, ia, ib) => { const s = pos.length / 3; for (const [p, y, k] of [[a, ya, ia], [b, ya, ia], [a, yb, ib], [b, yb, ib]]) pos.push(p[1] * (1 - k * .1) * S, ly(y), lz(p[0] + k * 26)); idx.push(s, s + 1, s + 2, s + 1, s + 3, s + 2); };
    for (let i = 0; i < o.length - 1; i++) vegg(o[i], o[i + 1], y1, y0, inn, 0);
    for (const [y, f] of [[y0, 1], [y1, 0]]) { const s = pos.length / 3; o.forEach(p => pos.push(p[1] * S, ly(y), lz(p[0]))); for (let i = 0; i < (o.length - 1) / 2 | 0; i++) { const a = s + i, b = s + i + 1, c = s + o.length - 1 - i, d = c - 1; if (f) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d); } }
    return lagGeo(pos, idx);
  }

  // [form, farge, x, y, z, bredde, høyde, dybde, rx, ry, rz]. Behold indeksene ved sammenslåing.
  function samle(deler) {
    const pos = [], nor = [], col = [], idx = [], c = new THREE.Color();
    for (const [form, f, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0] of deler) {
      const g = f === undefined ? form : form.clone().scale(sx, sy, sz).applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz))).translate(x, y, z);
      const n = pos.length / 3; for (const i of g.index.array) idx.push(i + n);
      pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
      if (f !== undefined) { c.set(f); for (let i = 0; i < g.attributes.position.count; i++) col.push(c.r, c.g, c.b); }
    }
    const g = new THREE.BufferGeometry().setIndex(idx);
    for (const [navn, data] of [['position', pos], ['normal', nor], ['color', col]]) if (data.length) g.setAttribute(navn, new THREE.Float32BufferAttribute(data, 3));
    return g;
  }

  function kupe(kasse, kval, trekk) {
    const hvit = 0xf6faff, sort = 0x07080a, sete = 0x253048, lilla = 0x844c82, rod = 0xe32136;
    const boks = new THREE.BoxGeometry(), kule = new THREE.SphereGeometry(1, 6 + kval, 4 + kval), n = 8 + 2 * kval;
    const liten = new THREE.SphereGeometry(1, 5 + kval, kval > 1 ? 4 : 3);
    const stoff = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .56 });
    stoff.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*.38;'); };
    const del = (navn, deler, mor = kasse, mat = stoff) => {
      const m = new THREE.Mesh(samle(deler), mat); m.name = navn; mor.add(m); return m;
    };
    const fast = [[boks, sort, 0, .5, 0, 1.02, .42, 4.2], [boks, sort, 0, .3, 0, 1.5, .06, 2.1],
      [boks, sort, 0, .66, -.28, 1.56, .12, 2.18], [boks, sort, 0, .81, .66, 1.59, .23, .38],
      [boks, sete, 0, .896, .504, 1.51, .07, .11], [boks, sort, .36, .91, .42, .064, .064, .19, .39],
      [boks, sort, 0, .82, -1.267, 1.59, .24, .07],
      [boks, sete, 0, .75, -.95, 1.4, .1, .46], [boks, sete, 0, .89, -1.15, 1.4, .28, .11, -.19]];
    for (const s of [1, -1]) {
      fast.push([new THREE.SphereGeometry(.12, 12, 8), lilla, s * .97, ly(134), lz(668), 1.05, .62, .6],
        [boks, sort, s * .86, ly(146), lz(664), .16, .03, .05],
        [new THREE.CylinderGeometry(.05, .05, .22, 12, 1, true), 0x99a0a6, s * .585, ly(366), lz(1672), 1, 1, 1, Math.PI / 2],
        [boks, sort, s * .773, .812, -.38, .07, .23, 1.85], [boks, sete, s * .776, .922, -.37, .106, .028, 1.8],
        [boks, sete, s * .36, .89, -.19, .5, .42, .1, -.13], [boks, sort, s * .36, 1.097, -.227, .27, .16, .085, -.13],
        [boks, sort, s * .36, 1.046, -1.18, .27, .12, .1]);
    }
    const matt = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: THREE.DoubleSide });
    // Lilla speil og blanke eksosrør beholder overflatene sine i samme kall som de mørke delene.
    matt.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <metalnessmap_fragment>',
      '#include <metalnessmap_fragment>\n if(vColor.r>.3){ metalnessFactor=.9; roughnessFactor=.3; }else if(vColor.r>.2) roughnessFactor=.4;'); };
    del('Fast', fast, kasse, matt);
    const deksel = del('Taktrekk', [[trekk, 0x182033], [boks, sete, 0, .935, -1.266, 1.59, .025, .042]], kasse, matt);

    // Nisselue med bøyd topp. Dusken følger tuppen også når den fjærer.
    const kant = new THREE.CylinderGeometry(.44, .46, .13, n), topp = new THREE.CylinderGeometry(.035, .42, .46, n, 3, true);
    const p = topp.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = p.getY(i) / .46 + .5;
      p.setY(i, .04 + .46 * t - .17 * t ** 4); p.setZ(i, p.getZ(i) - .56 * t * t);
    }
    topp.computeVertexNormals();
    const lue = del('Taklue', [[kant, hvit]], kasse), dusk = del('Dusk', [[topp, rod], [kule, hvit, 0, .287, -.59, .122]], lue);
    lue.position.set(0, 1.426, -.39);
    const is = [], tapp = new THREE.ConeGeometry(1, 1, 5, 1, true).rotateX(Math.PI);
    function heng(x, y, z, h) {
      const v = Math.sin(is.length * 73.7) ** 2, r = .012 + .015 * v;
      is.push([tapp, v > .5 ? 0x9ad9ff : 0xd0f5ff, x, y - h / 2, z, r, h, r, 0, 0, .15 * v - .075]);
    }
    for (const s of [1, -1]) {
      for (let i = 0; i < 18; i++) heng(s * .848, .3, .99 - i * .119, .08 + .16 * Math.sin(i * 5 + s) ** 2);
      for (let i = 0; i < 14; i++) heng((i - 6.5) * .104, s > 0 ? .201 : .35, s > 0 ? 2.285 : -2.59, .06 + .12 * Math.cos(i * 4 + s) ** 2);
      for (let i = -1; i <= 1; i++) heng(s * (.97 + i * .056), 1, .409, .09 + .059 * Math.cos(i + s));
    }
    const istapper = del('Istapper', is);

    const ratt = del('Ratt', [[new THREE.TorusGeometry(.144, .017, 4 + kval, n + 4), sort],
      [boks, 0x566078, 0, 0, 0, .28, .023, .018], [boks, sort, 0, -.08, 0, .026, .13, .025],
      [liten, sort, 0, 0, 0, .049, .049, .033], [boks, hvit, 0, .145, 0, .017, .035, .036]]);
    ratt.position.set(.36, .946, .335); ratt.rotation.x = .39;
    const visir = new THREE.SphereGeometry(1, n, 3, .43, Math.PI - .86, 1.18, .74);
    const hjelm = new THREE.SphereGeometry(1, n + 4, 6 + kval), merke = new THREE.CircleGeometry(.064, n + 2), strek = new THREE.PlaneGeometry();
    const bakskall = new THREE.SphereGeometry(1, n + 4, 6 + kval, Math.PI * 1.08, Math.PI * .84), stripe = new THREE.TorusGeometry(1, .03, 3, n + 4, Math.PI * .8).rotateZ(Math.PI * .1).rotateY(Math.PI / 2);
    const erme = new THREE.CylinderGeometry(.047, .061, 1, 5 + kval);
    const opp = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3();
    function strekk(m, a, b) {
      v.subVectors(b, a); m.scale.y = v.length(); m.quaternion.setFromUnitVectors(opp, v.normalize());
      m.position.lerpVectors(a, b, .5);
    }
    function figur(navn, f) {
      const person = new THREE.Group(); kasse.add(person);
      // Etter printfiguren: stort hjelmhode på liten kropp. Farget foran, hvit bak, to striper over toppen, sort visir og nummeret bak.
      const annen = navn === 'aksel' ? 0x3b83bd : 0x844c82, R = [.218, .212, .226];
      const h = [[hjelm, f, 0, 0, 0, R[0], R[1], R[2]], [bakskall, hvit, 0, 0, 0, R[0] * 1.012, R[1] * 1.012, R[2] * 1.012],
        [visir, 0x050919, 0, .004, .008, R[0] * 1.015, R[1] * 1.03, R[2] * 1.03],
        [new THREE.CylinderGeometry(.19, .17, .03, n + 4), 0xf9a800, 0, -.112, 0, 1, 1, 1.07],
        [kule, f, 0, -.118, .118, .15, .062, .1],
        [strek, 0x99dcff, .07, .05, .226, .065, .011, 1, -.22, .31, -.08]];
      for (const s of [1, -1]) h.push([stripe, annen, s * .034, 0, 0, R[0] * 1.02, R[1] * 1.02, R[2] * 1.02], [stripe, hvit, s * .075, 0, 0, R[0] * 1.0, R[1] * 1.0, R[2] * 1.0]);
      // Startnummeret i en rundell bak på hjelmen, tegnet med sju segmenter.
      h.push([merke, 0xf9a800, 0, .01, -R[2] * 1.006, 1.5, 1.5, 1, 0, Math.PI], [merke, f, 0, .01, -R[2] * 1.012, 1.28, 1.28, 1, 0, Math.PI]);
      for (const d of [-1, 1]) for (let i = 0; i < 7; i++) {
        if (d < 0 ? i === 3 || i === 6 : navn === 'aksel' && i === 4) continue;
        const x = d * .026 + (i < 3 ? 0 : i % 2 ? -.016 : .016), y = .01 + (i < 3 ? (1 - i) * .036 : i < 5 ? .018 : -.018);
        h.push([strek, hvit, -x, y, -R[2] * 1.02, i < 3 ? .042 : .011, i < 3 ? .011 : .037, 1, 0, Math.PI]);
      }
      let hode;
      if (typeof HJELMER !== 'undefined') { // den ekte hjelmen fra printfiguren
        const H = HJELMER[navn], les = (t, T) => { const s = atob(t), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new T(u.buffer); }, ge = new THREE.BufferGeometry();
        ge.setAttribute('position', new THREE.BufferAttribute(les(H.p, Float32Array), 3)); ge.setAttribute('normal', new THREE.BufferAttribute(les(H.n, Float32Array), 3)); ge.setAttribute('uv', new THREE.BufferAttribute(les(H.uv, Float32Array), 2)); ge.setIndex(new THREE.BufferAttribute(les(H.i, Uint16Array), 1));
        const tx = new THREE.TextureLoader().load(H.bilde); tx.flipY = false; tx.colorSpace = THREE.SRGBColorSpace;
        hode = new THREE.Group(); hode.name = navn; person.add(hode); const hm = new THREE.Mesh(ge, new THREE.MeshStandardMaterial({ map: tx, roughness: .4, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: .22, side: THREE.DoubleSide })); hm.scale.setScalar(.855); hm.castShadow = true; hode.add(hm);
        del('Krage', [[new THREE.CylinderGeometry(.115, .11, .035, n + 4), 0xf9a800, 0, -.152, 0]], hode);
      } else hode = del(navn, h, person);
      hode.position.set(0, 1.085, .0);
      const hatt = del('Hjelmlue', [[kant, hvit], [topp, rod], [liten, hvit, 0, .29, -.59, .13]], hode);
      hatt.position.set(0, .138, -.016);
      const kropp = [kule, f, 0, .83, 0, .176, .16, .125];
      function antrekk(hette) {
        const d = [kropp];
        for (const s of [1, -1]) {
          d.push([liten, hette ? 0x244570 : f, s * .089, .759, .147, .085, .078, .184]);
          if (!hette) d.push([boks, hvit, s * .086, .878, .106, .031, .167, .017, -.17, s * .32, -s * .18]);
        }
        if (hette) d.push([kule, f, 0, .98, -.102, .2, .102, .107], [boks, hvit, 0, .887, .13, .1, .05, .012, -.18, 0, .13],
          [boks, f, 0, .887, .138, .016, .054, .006, -.18, 0, -.42]);
        return del(hette ? 'Hettegenser' : 'Kjøredress', d, person);
      }
      const dress = antrekk(false), genser = antrekk(true);
      const armer = [1, -1].map(s => {
        const over = del('Overarm', [[erme, f], [liten, f, 0, .49, 0, .059, .33, .059]], person);
        const under = del('Underarm', [[erme, f], [liten, hvit, 0, .48, 0, .06, .3, .061]], person);
        const skulder = new THREE.Vector3(s * .151, .916, .025), albue = new THREE.Vector3(), hand = new THREE.Vector3();
        return kjorer => {
          if (kjorer) { hand.set(s * .144, .015, 0).applyQuaternion(ratt.quaternion); hand.y += ratt.position.y; hand.z += ratt.position.z; }
          else hand.set(s * .102, .842, .235);
          albue.lerpVectors(skulder, hand, .49); albue.x += s * .045; albue.y -= kjorer ? .072 : .052;
          strekk(over, skulder, albue); strekk(under, albue, hand);
        };
      });
      return (valg, styr, kreng) => {
        const kjorer = valg.forer === navn;
        person.position.x = kjorer ? .36 : -.36;
        genser.visible = valg.drakt === 'hettegenser'; dress.visible = !genser.visible;
        hatt.visible = valg.hjelmlue; hatt.scale.set(.25, valg.kabriolet ? .3 : .2, .25);
        hode.position.x = -.034 * kreng; hode.rotation.set(0, styr * (kjorer ? .48 : .27), kreng * .11);
        for (const flytt of armer) flytt(kjorer);
      };
    }
    const aksel = figur('aksel', lilla), jakob = figur('jakob', 0x3b83bd);
    let vx = 0, vy = 0, styr = 0, kreng = 0;
    return (valg, t, dt) => {
      deksel.visible = valg.kabriolet; lue.visible = valg.lue && !valg.kabriolet; istapper.visible = valg.istapper;
      if (t) {
        styr = t.styr || 0; kreng = THREE.MathUtils.clamp((t.al || 0) / 10, -1, 1);
        const r = dusk.rotation, a = THREE.MathUtils.clamp((t.a || 0) / 9, -1, 1);
        vx += ((-.24 * a - r.x) * 55 - vx * 6) * dt; vy += ((.32 * kreng - r.y) * 55 - vy * 6) * dt;
        r.x += vx * dt; r.y += vy * dt;
      }
      ratt.rotation.z = -1.67 * styr;
      aksel(valg, styr, kreng); jakob(valg, styr, kreng);
    };
  }

  function lag(kval) {
    const g = new THREE.Group(), kasse = new THREE.Group(); g.add(kasse);
    const atlas = new THREE.TextureLoader().load(GRAFIKK.atlas); atlas.colorSpace = THREE.SRGBColorSpace; atlas.anisotropy = kval ? 8 : 2;
    const u = { uAtlas: { value: atlas }, uBrems: { value: 0 }, uLys: { value: 0 }, uApen: { value: false },
      uLakk: { value: new THREE.Color() }, uFront: { value: new THREE.Color(0xa7c7e1) }, uFrontPaa: { value: false }, uStriper: { value: new THREE.Color(0x844c82) }, uMal: { value: false }, uBytt: { value: false },
      uFelg: { value: new THREE.Color() }, uType: { value: 0 }, uFarg: { value: false } };
    const lakk = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .42, metalness: 0, clearcoat: .7, clearcoatRoughness: .12, side: THREE.DoubleSide, envMapIntensity: 1.5 });
    lakk.onBeforeCompile = s => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL; varying vec3 vN2;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position; vN2=normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vL; varying vec3 vN2; uniform sampler2D uAtlas; uniform float uBrems, uLys; float glass=0.; vec3 lys=vec3(0.);
        uniform vec3 uLakk, uStriper, uFront; uniform bool uMal, uBytt, uApen, uFrontPaa;
        vec3 hent(vec2 p){ return texture2D(uAtlas, vec2(p.x/2048., 1.-p.y/2048.)).rgb; }
        // Farg hver projeksjon separat, i lineart lys.
        vec3 mal(vec3 c, float hvit, bool band){
          float lilla=band ? smoothstep(.009,.125,min(c.r,c.b)-c.g) : 0.;
          if(lilla>0. && hvit>0.){
            // Skill ut den hvite delen av kantpikslene langs stripene.
            float grunn=max(0.,c.g-.068*lilla);
            vec3 trykk=uBytt ? uStriper*min(1.1*lilla,max(0.,(c.r-grunn)*4.65)) : max(c-grunn,vec3(0.));
            return grunn*uLakk+trykk;
          }
          if(uBytt && lilla>0.) return mix(c,uStriper*clamp(c.r*4.65,.28,1.35),lilla);
          if(uMal) c*=mix(vec3(1.),uLakk,hvit*smoothstep(.09,.34,min(c.r,min(c.g,c.b))));
          return c;
        }
        // Framskjerm og panser toner fra isblatt til lakkfargen, som pa originalen der de toner til hvitt.
        vec3 ton(vec3 c, float x, float lilla){
          if(uFrontPaa){ // egen farge på fronten: bare det isblå byttes, krystaller, lykter og fanger står
            float bla=smoothstep(.03,.12,c.b-c.r)*step(c.r,c.g+.03)*(1.-lilla);
            c=mix(c,uFront*min(1.6,dot(c,vec3(.3333))/.52),bla);
          }
          if(!uMal) return c;
          return c+min(c.r,min(c.g,c.b))*smoothstep(330.,520.,x)*(1.-lilla)*(uLakk-1.);
        }
        vec3 sidefarge(vec3 c, vec2 p){
          if((uMal || uFrontPaa) && p.x<527.) return ton(c,p.x,0.);
          if(!uMal || (p.y<169. && p.x>920. && p.x<1145.)) return c;
          // Gullkanten og den hvite dekalen med liten skrift har egne konturer.
          float d=distance(p,vec2(710.,266.))-83.5;
          vec2 q=abs(p-vec2(1011.,247.))-vec2(88.,52.);
          float skilt=length(max(q,0.))-9.;
          float kant=max(.75,.5*fwidth(d));
          float hvit=smoothstep(-kant,kant,d)*smoothstep(-1.,1.,skilt);
          if(p.x>1612. && p.y<290.) hvit*=smoothstep(.07,.26,c.g);
          return mal(c,hvit,false);
        }`)
        .replace('#include <map_fragment>', `
        vec2 px=vec2(804.-vL.z/.003, 480.-vL.y/.003); float vx=vL.x/.003;
        if(abs(vx)>150. && (distance(px,vec2(308.,362.))<127. || distance(px,vec2(1300.,362.))<127.)) discard;
        vec3 nn=normalize(vN2); vec3 w=pow(abs(nn),vec3(7.)); if(vL.y>.93) w.z=0.; if(px.x>90.&&px.x<1600.) w.z=0.;
        if(px.x<100.&&nn.z>.2) w.x*=.03;
        w/=max(w.x+w.y+w.z,1e-4);
        vec3 cT=hent(vec2(px.x, 355.5+vx));
        vec3 cS=nn.x>0. ? hent(vec2(px.x,712.+px.y)) : hent(vec2(1715.-px.x,1210.+px.y));
        float fy=clamp(px.y-100.,2.,338.);
        vec3 cF=nn.z>0. ? hent(vec2(clamp(355.5+vx,2.,710.),1708.+fy)) : hent(vec2(712.+clamp(355.5-vx,2.,710.),1708.+fy));
        vec3 cc=cS*w.x+cT*w.y+cF*w.z;
        float lum=dot(cc,vec3(.3,.6,.1)); glass=(vL.y>.92&&lum<.09)?1.:0.;
        float x=px.x, y=px.y, av=abs(vx);
        // Innsiden av listene. Hold av plass til viskere, solstripe og B-stolpe.
        bool front=x>542.+.00043*av*av && x<680.+.00013*av*av && av<254.-.305*(x-545.);
        bool side=av>200. && y>max(54.+.00048*(x-875.)*(x-875.),159.-.665*(x-610.))
          && y<161. && x<872.+.21*(161.-y);
        if(glass>.5 && (front || side)) discard;
        if(uApen && av>200. && x<728. && y<169. && y>159.-.665*(x-610.)) discard;
        float red=smoothstep(.1,.22,cc.r-2.2*cc.g)*step(cc.b,cc.r*.35)*step(1560.,px.x)*step(.5,vL.y);
        if(uMal || uBytt){
          bool tak=x>726. && x<1204., bak=x>1374.;
          bool felt=av<90. && y<298.;
          bool rute=(x>=1204. && x<=1374. && av<224.) || (x>920. && x<1145. && av>217.);
          bool hvitt=x>527. && !rute && (x>726. || av>(x<550. ? 266. : 221.));
          float li=smoothstep(.009,.125,min(cT.r,cT.b)-cT.g);
          cT=mal(cT,hvitt ? 1. : 0.,
            felt && (tak || bak || (x>51. && x<514.)));
          if((uMal || uFrontPaa) && x<=527.) cT=ton(cT,x,li);
          cS=sidefarge(cS,px);
          bool plate=av<89. && y>=225. && y<=263.;
          if(nn.z>0.) cF=mal(cF,0.,av<89. && y<235.);
          else if(!plate && y<373.) cF=mal(cF,1.,av<89. && y<291.);
          cc=cS*w.x+cT*w.y+cF*w.z;
        }
        diffuseColor.rgb*=cc*1.04;
        lys+=vec3(1.,.05,.03)*red*(.8*uLys+uBrems*4.);
        if(nn.z>.4&&px.x<110.){ float ax=abs(vx); float l=min(distance(vec2(ax,px.y),vec2(240.,271.)),distance(vec2(ax,px.y),vec2(175.,271.))); lys+=vec3(1.,.93,.78)*smoothstep(25.,14.,l)*uLys*3.2; }`)
        .replace('#include <opaque_fragment>', 'if(!gl_FrontFacing && vL.y>.92 && px.x>510. && px.x<1390.) outgoingLight=vec3(.009,.013,.022);\n #include <opaque_fragment>')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.12,glass);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=lys+diffuseColor.rgb*(1.-glass)*.085*uLys;');
    };
    const plate = [[186, 283], [75, 285], [44, 270], [26, 236], [20, 170], [20, 0]];
    const { skall, tak, trekk } = karosseri(), form = samle([[fanger(plate, 299, 358)], [fanger(plate.map(p => [p[0] - (p[0] > 180 ? 26 : 0), p[1]]), 358, 421, 1)],
      [fanger([[1560, 279], [1640, 272], [1675, 250], [1692, 200], [1698, 100], [1698, 0]].map(p => [p[0], -p[1]]), 306, 372, 0)], [skall]]);
    const bil = new THREE.Mesh(form, lakk); bil.castShadow = true; bil.receiveShadow = !!kval; kasse.add(bil);
    const flytt = kupe(kasse, kval, trekk);
    // hjul
    const dekk = new THREE.MeshStandardMaterial({ color: 0x0e0f11, roughness: .85 }), side = new THREE.MeshStandardMaterial({ map: atlas, roughness: .55 });
    side.onBeforeCompile = s => {
      Object.assign(s.uniforms, u);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n uniform int uType; uniform vec3 uFelg; uniform bool uFarg;')
        .replace('#include <map_fragment>', `#include <map_fragment>
        if(uFarg || uType!=0){
          vec2 p=vMapUv*2048.-vec2(1902.,206.);
          float r=length(p), kant=max(.7,.5*fwidth(r));
          vec3 c=diffuseColor.rgb;
          if(uType==0){
            // Behold hull, bolter og lysreflekser i originalfelgen.
            c=uFelg*min(1.,c.g*48.)*(.75+.25*c.g);
          }else{
            bool turbin=uType==2;
            float a=atan(p.y,p.x)+(turbin ? .006*r : 0.), ant=turbin ? 19. : 5.;
            float d=(fract(a*ant/6.2831853+.5)-.5)*6.2831853*r/ant;
            float bredde=turbin ? .06*r+1. : 7.+.085*r;
            float eike=1.-smoothstep(bredde-kant,bredde+kant,abs(d));
            float ring=smoothstep(68.-kant,68.+kant,r);
            vec3 metall=uFarg ? uFelg : vec3(.38,.45,.55);
            c=mix(vec3(.006,.009,.014),metall*mix(.56+.27*d/bredde,1.,ring),max(ring,eike));
          }
          float felg=smoothstep(19.-kant,19.+kant,r)*(1.-smoothstep(75.-kant,75.+kant,r));
          diffuseColor.rgb=mix(diffuseColor.rgb,c,felg);
        }`);
    };
    const R = 118 * S, kapp = new THREE.CircleGeometry(R * .985, 36), uv = kapp.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (1780 + 122 + (uv.getX(i) - .5) * 236) / 2048, 1 - (1720 + 122 - (uv.getY(i) - .5) * 236) / 2048);
    const syl = new THREE.CylinderGeometry(R, R, .235, 36, 1, true); syl.rotateZ(Math.PI / 2);
    const pigg = new THREE.InstancedMesh(new THREE.BoxGeometry(.012, .012, .012), new THREE.MeshStandardMaterial({ color: 0xcfd6dc, metalness: .8, roughness: .3 }), 0);
    const hjul = [];
    for (const [X, s] of [[308, 1], [308, -1], [1300, 1], [1300, -1]]) {
      const nav = new THREE.Group(), rull = new THREE.Group(); nav.position.set(s * (355.5 - 103) * S, R, lz(X)); nav.add(rull);
      const a = new THREE.Mesh(syl, dekk); rull.add(a);
      const k = new THREE.Mesh(kapp, side); k.rotation.y = s * Math.PI / 2; k.position.x = s * .1176; rull.add(k);
      const p = new THREE.InstancedMesh(pigg.geometry, pigg.material, 48), m = new THREE.Matrix4();
      for (let i = 0; i < 48; i++) { const v = i / 48 * Math.PI * 2; m.makeRotationX(v); m.setPosition(((i * 7) % 5 - 2) * .045, Math.cos(v) * R, Math.sin(v) * R); p.setMatrixAt(i, m); } rull.add(p);
      g.add(nav); hjul.push({ nav, rull, foran: X < 800 });
    }
    // mørk kontakt mot isen, så bilen ikke svever når den står i skyggen
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; { const q = cv.getContext('2d'), r = q.createRadialGradient(64, 64, 8, 64, 64, 64); r.addColorStop(0, 'rgba(12,24,48,.75)'); r.addColorStop(.55, 'rgba(12,24,48,.5)'); r.addColorStop(1, 'rgba(12,24,48,0)'); q.fillStyle = r; q.fillRect(0, 0, 128, 128); }
    const kont = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 5.9), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 })); kont.rotation.x = -Math.PI / 2; kont.position.set(0, .02, -.1); kont.renderOrder = 2; g.add(kont);
    // Én lyskjegle fra hver frontlykt til natt. De spriker litt, så man ser to felt på isen.
    const kjegler = [1, -1].map(s => { const l = new THREE.SpotLight(0xffe9c4, 0, 75, .3, .75, 1.1); l.position.set(s * .62, .63, 2.3); l.target.position.set(s * 2.1, -.1, 16); g.add(l, l.target); return l; });
    // Lyset treffer isen nesten flatt og blir svakt, så hver lykt får også et felt som lysner isen under seg (bilde x (1 + felt)).
    const fc = document.createElement('canvas'); fc.width = 96; fc.height = 192; { const q = fc.getContext('2d'), im = q.createImageData(96, 192); for (let y = 0; y < 192; y++) for (let x = 0; x < 96; x++) { const d = (1 - (y + .5) / 192) * 55, w = .3 + d * .08, a = ((x + .5) / 96 - .5) * 14 / w, k = Math.exp(-a * a * 1.3) * Math.min(1, .25 + d / 12) * Math.min(1, d) * (1 - d / 55), o = (y * 96 + x) * 4; im.data[o] = 255 * k; im.data[o + 1] = 232 * k; im.data[o + 2] = 178 * k; im.data[o + 3] = 255; } q.putImageData(im, 0, 0); }
    const fm = new THREE.MeshBasicMaterial({ color: new THREE.Color(.6, .6, .6), map: new THREE.CanvasTexture(fc), transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
    const hc = document.createElement('canvas'); hc.width = hc.height = 64; { const q = hc.getContext('2d'), r = q.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,240,205,.95)'); r.addColorStop(.25, 'rgba(255,225,170,.4)'); r.addColorStop(1, 'rgba(255,215,150,0)'); q.fillStyle = r; q.fillRect(0, 0, 64, 64); }
    const hm = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(hc), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
    const natt = new THREE.Group(); g.add(natt);
    for (const s of [1, -1]) {
      const arm = new THREE.Group(), f = new THREE.Mesh(new THREE.PlaneGeometry(14, 55).rotateX(-Math.PI / 2).rotateY(Math.PI), fm); arm.position.set(s * .62, .03, 2.35); arm.rotation.y = s * .115; f.position.z = 27.5; f.renderOrder = 3; arm.add(f); natt.add(arm);
      const h = new THREE.Sprite(hm); h.position.set(s * .62, .63, 2.5); h.scale.setScalar(1); h.renderOrder = 6; natt.add(h);
    }
    const lys = { kjegler, sett(v) { natt.visible = v > 0; kjegler.forEach(l => { l.intensity = v; }); } };
    const valg = { lue: false, istapper: false, kabriolet: false, forer: 'aksel', drakt: 'kjoredress', hjelmlue: false };
    const typer = ['standard', 'eiker', 'turbin'];
    function tilpass(v = {}) {
      for (const k of ['lue', 'istapper', 'kabriolet', 'hjelmlue']) if (v[k] !== undefined) valg[k] = !!v[k];
      if (['aksel', 'jakob'].includes(v.forer)) valg.forer = v.forer;
      if (['kjoredress', 'hettegenser'].includes(v.drakt)) valg.drakt = v.drakt;
      if (v.lakk !== undefined) u.uLakk.value.set(v.lakk);
      if (v.striper !== undefined) u.uStriper.value.set(v.striper);
      if (v.front !== undefined) { u.uFrontPaa.value = v.front !== null && v.front !== 0xa7c7e1; if (u.uFrontPaa.value) u.uFront.value.set(v.front); }
      const f = v.felg || {};
      if (typer.includes(f.type)) u.uType.value = typer.indexOf(f.type);
      if (f.farge !== undefined) { u.uFarg.value = f.farge !== null; if (u.uFarg.value) u.uFelg.value.set(f.farge); }
      const lakk = u.uLakk.value.getHex(), striper = u.uStriper.value.getHex();
      u.uMal.value = lakk !== 0xffffff; u.uBytt.value = striper !== 0x844c82; u.uApen.value = valg.kabriolet;
      form.setDrawRange(0, form.index.count - (valg.kabriolet ? tak : 0)); flytt(valg);
      return { ...valg, lakk, striper, felg: { type: typer[u.uType.value], farge: u.uFarg.value ? u.uFelg.value.getHex() : null } };
    }
    tilpass();
    let rx = 0, rz = 0, vrx = 0, vrz = 0;
    return {
      g, kasse, hjul, u, lys, tilpass,
      // t = { x, z, yaw, styr, fart, a, al, gass, brems, hb }
      sett(t, dt = 0) {
        const styr = t.styr || 0, fart = t.fart || 0;
        g.position.set(t.x || 0, 0, t.z || 0); g.rotation.y = t.yaw || 0;
        // Stramt understell: lite krenging, godt dempet, ingen vugging.
        const mz = Math.max(-1, Math.min(1, (t.al || 0) / 9)) * .034, mx = Math.max(-1, Math.min(1, -(t.a || 0) / 8)) * .017;
        dt = Math.min(dt, .05); vrz += ((mz - rz) * 160 - vrz * 24) * dt; rz += vrz * dt; vrx += ((mx - rx) * 160 - vrx * 24) * dt; rx += vrx * dt;
        kasse.rotation.set(rx, 0, rz); flytt(valg, t, dt);
        for (const h of hjul) { if (h.foran) h.nav.rotation.y = styr; h.rull.rotation.x += (h.foran ? fart * Math.cos(t.vinkel || 0) : (t.hb > .5 ? 0 : fart * (1 + (t.spinn || 0) * .8))) * dt / R * (t.bak ? -1 : 1); }
        u.uBrems.value = Math.max(t.brems || 0, t.hb > .5 ? .8 : 0);
      }
    };
  }
  return { lag };
})();
