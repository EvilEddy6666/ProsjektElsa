// Alle kopier deler geometri og materiale, men hodene kan beveges hver for seg.
const Ekstra = (() => {
  const lilla = 0x844c82, hvit = 0xfffbef, gull = 0xffbd32, rød = 0xe52235, svart = 0x151828;
  const hodeY = 2.1, pi = Math.PI, helning = Math.tan(pi / 12); // frontflatene på tolvkanten
  let kropp, hode, kjegleGeo, mat;

  function del(geo) {
    if (!mat) {
      mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .65 });
      mat.onBeforeCompile = s => {
        s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * .22;');
      };
    }
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    return m;
  }

  // Profil nedenfra og opp. Fargefeltene deler kant, uten skjulte lokk mellom dem.
  function dreid(n, y, r, lag, bunn, topp, x = 0, z = 0) {
    const d = [], lokk = new THREE.CircleGeometry(1, n, pi / 2);
    if (bunn) d.push([lokk, bunn, x, y, z, r, r, r, pi / 2]);
    for (const [h, a, f] of lag) {
      d.push([new THREE.CylinderGeometry(a, r, 1, n, 1, true), f, x, (y + h) / 2, z, 1, h - y, 1]);
      y = h; r = a;
    }
    if (topp) d.push([lokk, topp, x, y, z, r, r, r, -pi / 2]);
    return d;
  }

  // Avskårne hjørner gir en bred, flat front til uniformen.
  function plate(x, z, k, h, fas = 0) {
    const s = new THREE.Shape();
    s.moveTo(x - k, z); s.lineTo(x, z - k); s.lineTo(x, k - z); s.lineTo(x - k, -z);
    s.lineTo(k - x, -z); s.lineTo(-x, k - z); s.lineTo(-x, z - k); s.lineTo(k - x, z);
    return new THREE.ExtrudeGeometry(s, { depth: h - 2 * fas, bevelEnabled: !!fas, bevelSegments: 1,
      bevelThickness: fas, bevelSize: fas }).rotateX(-pi / 2).translate(0, fas, 0);
  }

  function påBakken(deler) {
    const g = Jul.samle(deler);
    g.computeBoundingBox();
    return g.translate(0, -g.boundingBox.min.y, 0);
  }

  function kjegle() {
    if (!kjegleGeo) {
      const r = y => .216 - .25 * y;
      kjegleGeo = påBakken([[plate(.227, .227, .048, .065, .013), 0x262338],
        ...dreid(12, .065, r(.065), [.22, .34, .47, .58, .7].map((y, i) => [y, r(y), i % 2 ? hvit : lilla]), null, lilla)]);
    }
    const g = new THREE.Group();
    g.add(del(kjegleGeo));
    return g;
  }

  // Flytt hvert loddrette kantpar sammen så båndet følger skallet rundt.
  function bånd(r, h, høyder, start = 0) {
    const g = new THREE.CylinderGeometry(r, r, h, høyder.length - 1, 1, true, start, (høyder.length - 1) * pi / 6);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + høyder[i % høyder.length]);
    return g;
  }

  function lagKropp() {
    const kule = new THREE.IcosahedronGeometry(1), fot = plate(.157, .242, .075, .166);
    const knapp = new THREE.ConeGeometry(.043, .03, 6, 1, true).rotateX(pi / 2);
    const d = [
      ...dreid(14, 0, .55, [[.085, .55, lilla], [.12, .53, gull]], lilla, lilla),
      [plate(.37, .25, .105, .86), rød, 0, .89],
      [plate(.38, .26, .105, .095), svart, 0, 1.015],
      ...dreid(8, 1.745, .224, [[1.8, .224, gull], [1.87, .157, 0xe6a166]], null, 0xffcb91),
      // Tromma med brede, hvite beslag og seks gylne spisser.
      ...dreid(12, .815, .382, [[.88, .365, hvit], [1.165, .365, lilla], [1.23, .382, hvit]], hvit, hvit, 0, .53),
      [bånd(.374, .059, Array.from({ length: 13 }, (_, i) => i % 2 ? .9 : 1.145)), gull, 0, 0, .53]
    ];
    const rem = new THREE.PlaneGeometry(.094, .646);
    const arm = new THREE.CylinderGeometry(.121, .105, .416, 6);
    const skulder = new THREE.CylinderGeometry(.149, .158, .104, 6);
    const mansjett = new THREE.CylinderGeometry(.13, .13, .115, 6);
    const stav = new THREE.CylinderGeometry(.027, .027, 1, 5, 1, true);
    for (const s of [-1, 1]) {
      const x = s * .178;
      const stripe = new THREE.PlaneGeometry(.068, .36).rotateY(s * pi / 2);
      d.push([fot, 0x10121c, x, .117, .086],
        ...dreid(6, .24, .144, [[.514, .169, svart], [.56, .169, gull], [.937, .151, 0x24325b]], null, null, x),
        [stripe, rød, s * .324, .738, 0, 1, 1, 1, 0, 0, s * .041],
        [rem, hvit, 0, 1.48, .26 + s * .004, 1, 1, 1, 0, 0, s * .78],
        [rem, hvit, 0, 1.48, -.26 + s * .004, 1, 1, 1, 0, pi, s * .78],
        [knapp, gull, s * .205, 1.398, .263], [knapp, gull, s * .205, 1.562, .263],
        [arm, rød, s * .494, 1.47, .032, 1, 1, 1, -.18, 0, s * .165],
        [skulder, gull, s * .46, 1.68],
        [arm, rød, s * .51, 1.305, .21, 1, 1, 1, pi / 2 - .14, 0, s * .13],
        [mansjett, gull, s * .489, 1.33, .378, 1, 1, 1, pi / 2 - .14, 0, s * .13],
        [kule, hvit, s * .467, 1.35, .487, .134, .13, .134]);
      // Én stikke løftet, den andre like over trommeskinnet.
      const a = new THREE.Vector3(s * .467, 1.35, .487), b = new THREE.Vector3(s * .09, s < 0 ? 1.64 : 1.3, .64);
      const v = b.clone().sub(a), m = a.lerp(b, .5);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize());
      d.push([stav.clone().scale(1, v.length(), 1).applyQuaternion(q), 0xffce82, m.x, m.y, m.z],
        [kule, gull, b.x, b.y, b.z, .068]);
    }
    return påBakken(d);
  }

  // Femtagget luemerke med hevet midtpunkt og kanter som følger lua.
  function stjerne() {
    const g = new THREE.CircleGeometry(.155, 10, pi / 2), p = g.attributes.position;
    p.setZ(0, .044);
    for (let i = 1; i < p.count; i++) {
      const r = i % 2 ? 1 : .48, x = p.getX(i) * r, y = p.getY(i) * r;
      p.setXYZ(i, x, y, .074 * y - Math.abs(x) * helning);
    }
    const merke = g.toNonIndexed();
    merke.computeVertexNormals();
    return merke;
  }

  function lagHode() {
    const hud = 0xffc18c, kule = new THREE.IcosahedronGeometry(1), skive = new THREE.CircleGeometry(1, 8);
    const smil = new THREE.RingGeometry(.108, .14, 6, 1, pi * 1.19, pi * .62), p = smil.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, -Math.abs(p.getX(i)) * helning);
    smil.computeVertexNormals();
    const d = [
      ...dreid(12, -.29, .238, [[-.205, .33, hud], [.23, .33, hud]], hud),
      ...dreid(12, .2, .365, [[.255, .38, gull], [.69, .412, svart], [.835, .352, svart], [.9, .208, svart]], svart, svart),
      [bånd(.339, .055, [.16, -.133, -.183, -.195, -.183, -.133, .16], -pi / 2), gull],
      [kule, 0xf59665, 0, -.023, .327, .056, .057, .058],
      [smil, 0x691e2b, 0, -.025, .339, 1, .85, 1],
      [stjerne(), gull, 0, .47, .407],
      [new THREE.OctahedronGeometry(1), gull, .37, .55, .155, .1],
      [kule, rød, .444, .666, .152, .107, .202, .09, 0, 0, -.42],
      [kule, hvit, .5, .788, .152, .09, .105, .079, 0, 0, -.42]
    ];
    for (const s of [-1, 1]) {
      d.push([skive, svart, s * .115, .043, .309, .04, .058, 1, 0, s * pi / 12],
        [skive, hvit, s * .115 - .01, .061, .318 + s * .003, .013, .013, 1, 0, s * pi / 12],
        [skive, 0xff6362, s * .21, -.062, .254, .068, .059, 1, 0, s * pi / 4],
        [skive, gull, s * .346, .145, 0, .07, .07, 1, 0, s * pi / 2]);
    }
    return Jul.samle(d);
  }

  function soldat() {
    if (!kropp) kropp = lagKropp();
    if (!hode) hode = lagHode();
    const g = new THREE.Group(), h = del(hode);
    h.name = 'hode';
    h.position.y = hodeY;
    g.add(del(kropp), h);
    return g;
  }
  return { soldat, kjegle };
})();
