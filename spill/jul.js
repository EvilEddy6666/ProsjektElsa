// Julepynt til Julebanen: lyslenker, lysbuer, stort juletre, gaver, snømenn og nissens slede. Alt er egne former.
const Jul = (() => {
  // slår sammen deler til én geometri med farge per hjørne. del = [geometri, farge, x, y, z, sx, sy, sz, rx, ry, rz]
  function samle(deler) {
    const pos = [], nor = [], col = [], c = new THREE.Color(), m = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (const [geo, f, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0] of deler) {
      const g = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(m.compose(new THREE.Vector3(x, y, z), q.setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)));
      pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); c.set(f); for (let i = 0; i < g.attributes.position.count; i++) col.push(c.r, c.g, c.b);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
  }
  // sukkerstang som bilde, til det man skal samle
  function stang(g, w) {
    const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,236,190,.95)'); r.addColorStop(.4, 'rgba(255,190,90,.4)'); r.addColorStop(1, 'rgba(255,170,60,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w);
    const s = w / 256, vei = () => { g.beginPath(); g.moveTo(108, 214); g.lineTo(108, 92); g.arc(138, 92, 30, Math.PI, 0); g.lineTo(168, 112); }; g.save(); g.scale(s, s); g.translate(128, 128); g.rotate(.2); g.translate(-134, -132);
    g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 39; g.strokeStyle = '#8f1420'; vei(); g.stroke(); g.lineWidth = 32; g.strokeStyle = '#fff'; vei(); g.stroke();
    // striper på tvers av stanga: tegn dem på et eget lerret og klipp til formen
    const c = document.createElement('canvas'); c.width = c.height = 256; const k = c.getContext('2d'); k.lineCap = 'round'; k.lineWidth = 32; k.beginPath(); k.moveTo(108, 214); k.lineTo(108, 92); k.arc(138, 92, 30, Math.PI, 0); k.lineTo(168, 112); k.stroke(); k.globalCompositeOperation = 'source-in'; k.strokeStyle = '#d81e2c'; k.fillStyle = '#d81e2c';
    const m = document.createElement('canvas'); m.width = m.height = 256; const q = m.getContext('2d'); q.strokeStyle = '#d81e2c'; q.lineWidth = 13;
    for (let y = 100; y < 250; y += 27) { q.beginPath(); q.moveTo(84, y + 12); q.lineTo(132, y - 12); q.stroke(); }
    for (const a of [3.35, 4.1, 4.85, 5.6]) { q.beginPath(); q.moveTo(138 + Math.cos(a) * 8, 92 + Math.sin(a) * 8); q.lineTo(138 + Math.cos(a + .32) * 52, 92 + Math.sin(a + .32) * 52); q.stroke(); }
    q.beginPath(); q.moveTo(146, 98); q.lineTo(192, 112); q.stroke(); k.drawImage(m, 0, 0); g.drawImage(c, 0, 0);
    g.globalAlpha = .55; g.lineWidth = 5; g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(100, 206); g.lineTo(100, 92); g.arc(138, 92, 38, Math.PI, 4.9); g.stroke(); g.restore();
  }

  // v: { scene, kval, hoyde, avst, rnd, tekstur, lerret, granGeo, svinger, dep }
  function pynt(v) {
    const { scene, kval, hoyde, rnd } = v, mx = new THREE.Matrix4(), qt = new THREE.Quaternion(), ey = new THREE.Euler(), po = new THREE.Vector3(), sk = new THREE.Vector3(), C = new THREE.Color();
    const FARGE = [0xff3b30, 0xffc23d, 0x2fd06b, 0x4aa8ff, 0xff7ad0], pærer = [];
    const lys = (x, y, z, f, r = .1) => pærer.push([x, y, z, f, r]);
    const sett = (geo, mat, l, skygge) => { const m = new THREE.InstancedMesh(geo, mat, l.length); l.forEach(([x, y, z, s, ry = 0, f, rz = 0], i) => { m.setMatrixAt(i, mx.compose(po.set(x, y, z), qt.setFromEuler(ey.set(0, ry, rz)), Array.isArray(s) ? sk.set(...s) : sk.setScalar(s))); if (f !== undefined) m.setColorAt(i, C.set(f)); }); m.castShadow = !!skygge; m.frustumCulled = false; scene.add(m); return m; };
    const farget = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7 }), ens = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .55 });

    // lyslenker mellom stolper langs begge sider
    const stolper = [], steg = Bane.LENGDE / Math.round(Bane.LENGDE / 16), D = Bane.HALV + 2.7, ledd = kval ? 7 : 5;
    for (const d of [1, -1]) for (let i = 0, s = 0; s < Bane.LENGDE - 1; s += steg, i++) {
      const a = Bane.punkt(s, d * D), b = Bane.punkt(s + steg, d * D); stolper.push([a.x, 1.9, a.z, 1]);
      for (let j = 0; j < ledd; j++) { const f = j / ledd; lys(a.x + (b.x - a.x) * f, 3.7 - 4 * f * (1 - f) * .85, a.z + (b.z - a.z) * f, FARGE[(i * ledd + j) % 5]); }
    }
    sett(new THREE.CylinderGeometry(.05, .07, 3.9, 6), new THREE.MeshStandardMaterial({ color: 0x1f4a38, roughness: .8 }), stolper, kval > 1);

    // lysbuer over banen, med stjerne på toppen
    const stjerneForm = (r, tykk) => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832 + Math.PI / 2, q = i % 2 ? r * .45 : r; i ? s.lineTo(Math.cos(a) * q, Math.sin(a) * q) : s.moveTo(Math.cos(a) * q, Math.sin(a) * q); } const g = new THREE.ExtrudeGeometry(s, { depth: tykk, bevelEnabled: false }); g.translate(0, 0, -tykk / 2); return g; };
    const gull = new THREE.MeshStandardMaterial({ color: 0xffc23d, emissive: 0xffa61a, emissiveIntensity: .9, roughness: .4 }), gronn = new THREE.MeshStandardMaterial({ color: 0x1f4a38, roughness: .8 });
    for (const f of [.055, .2, .345, .5, .655, .8, .93]) {
      // legg buen der banen er rettest i nærheten
      let s0 = f * Bane.LENGDE, bk = 9; for (let o = -60; o <= 60; o += 8) { const k = Math.abs(Bane.punkt(f * Bane.LENGDE + o).k); if (k < bk - 1e-4) { bk = k; s0 = f * Bane.LENGDE + o; } }
      const p = Bane.punkt(s0), g = new THREE.Group(), R = Bane.HALV + 2.2, H = 7.2, kurve = new THREE.CatmullRomCurve3(Array.from({ length: 17 }, (_, i) => { const a = i / 16 * Math.PI; return new THREE.Vector3(Math.cos(a) * R, Math.max(-.2, Math.sin(a) ** .8 * H), 0); }));
      const rør = new THREE.Mesh(new THREE.TubeGeometry(kurve, 40, .17, 6), gronn); rør.castShadow = true; g.add(rør); const st = new THREE.Mesh(stjerneForm(1, .25), gull); st.position.y = H + .7; g.add(st);
      g.position.set(p.x, 0, p.z); g.rotation.y = Math.atan2(p.tx, p.tz); g.updateMatrixWorld(); scene.add(g);
      const n = kval ? 44 : 28; for (let i = 0; i <= n; i++) for (const z of [-.24, .24]) { const q = kurve.getPointAt(i / n); q.z = z; q.applyMatrix4(g.matrixWorld); lys(q.x, q.y + .1, q.z, i % 2 ? 0xffc23d : 0xfff1cf, .12); }
    }

    // det store juletreet midt inne i banen
    const TH = 52, tx = 0, tz = 30, ty = hoyde(tx, tz) - 1, gran = new THREE.Mesh(v.granGeo(10), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, side: THREE.DoubleSide })); gran.scale.set(TH * 1.15, TH, TH * 1.15); gran.position.set(tx, ty, tz); scene.add(gran);
    const topp = new THREE.Mesh(stjerneForm(3.4, .9), gull); topp.position.set(tx, ty + TH + 1.6, tz); scene.add(topp);
    const nT = kval ? 420 : 240; for (let i = 0; i < nT; i++) { const h = i / nT, a = h * 6.283 * 11, r = (.255 * (1 - h * .97)) * TH * 1.15 * .93; lys(tx + Math.cos(a) * r, ty + (.1 + h * .87) * TH, tz + Math.sin(a) * r, i % 3 ? FARGE[i % 5] : 0xfff1cf, .34); }

    lys(tx, ty + TH + 1.6, tz, 0xffb52e, 1.7);

    // gaver i svingene og under treet
    const eske = new THREE.BoxGeometry(1, 1, 1), kule = new THREE.SphereGeometry(1, 8, 6), G = [], papir = [0xc8242f, 0x844c82, 0x3b83bd, 0x1f7a4a, 0xf5f6f3, 0xf9a800];
    const haug = (x, z, n, sp, st) => { for (let i = 0; i < n; i++) { const a = rnd() * 6.3, r = Math.sqrt(rnd()) * sp, w = st * (.7 + rnd() * .8), h = w * (.6 + rnd() * .7), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; G.push([px, Math.max(0, hoyde(px, pz)) + h / 2 - .05, pz, [w, h, w * (.8 + rnd() * .4)], rnd() * 6.3, papir[i % 6]]); } };
    v.svinger.forEach(l => { const k = Bane.punkt(l.s).k > 0 ? -1 : 1; for (const o of [-16, 2, 18]) { const p = Bane.punkt(l.s + o, k * (Bane.HALV + 8.4)); haug(p.x, p.z, 5, 1.9, 1.05); } });
    for (let i = 0; i < 16; i++) haug(tx + Math.cos(i / 16 * 6.283) * 17, tz + Math.sin(i / 16 * 6.283) * 17, 3, 3, 2.8);
    sett(eske, ens, G, kval > 1);
    const bånd = samle([[eske, 0xffffff, 0, 0, 0, 1.02, 1.02, .16], [eske, 0xffffff, 0, 0, 0, .16, 1.02, 1.02], [kule, 0xffffff, -.14, .57, 0, .16, .09, .09, 0, 0, .5], [kule, 0xffffff, .14, .57, 0, .16, .09, .09, 0, 0, -.5]]);
    sett(bånd, ens, G.map((g, i) => [...g.slice(0, 5), g[5] === 0xf9a800 || g[5] === 0xf5f6f3 ? 0xc8242f : i % 2 ? 0xffc23d : 0xf5f6f3]));

    // snømenn med nisselue som ser på banen
    const kj = new THREE.ConeGeometry(1, 1, 10), sn = 0xf4f8ff, sv = 0x16181c, rød = 0xc8242f;
    const snømann = samle([[kule, sn, 0, .5, 0, .62, .56, .62], [kule, sn, 0, 1.28, 0, .45, .43, .45], [kule, sn, 0, 1.87, 0, .32], [kj, 0xff8a1f, 0, 1.87, .46, .06, .34, .06, Math.PI / 2], [kule, sv, .12, 1.97, .28, .045], [kule, sv, -.12, 1.97, .28, .045], [kule, sv, 0, 1.45, .42, .05], [kule, sv, 0, 1.23, .45, .05],
      [new THREE.TorusGeometry(.32, .08, 6, 14), 0x844c82, 0, 1.6, 0, 1, 1, 1, Math.PI / 2], [kule, 0xffffff, 0, 2.08, 0, .33, .1, .33], [kj, rød, .04, 2.42, 0, .29, .72, .29, 0, 0, -.12], [kule, 0xffffff, .09, 2.79, 0, .1], [new THREE.CylinderGeometry(.03, .02, .9, 5), 0x5a3b26, .68, 1.45, 0, 1, 1, 1, 0, 0, -1], [new THREE.CylinderGeometry(.03, .02, .9, 5), 0x5a3b26, -.68, 1.45, 0, 1, 1, 1, 0, 0, 1]]);
    const S = []; for (let s = 70, i = 0; s < Bane.LENGDE - 50; s += 62 + rnd() * 34, i++) { const d = (i % 2 ? 1 : -1) * (Bane.HALV + 7.6 + rnd() * 2), p = Bane.punkt(s, d), c = Bane.punkt(s - 14); S.push([p.x, Math.max(0, hoyde(p.x, p.z)) - .1, p.z, 1.15 + rnd() * .55, Math.atan2(c.x - p.x, c.z - p.z)]); }
    sett(snømann, farget, S, kval > 1);

    // nissens slede med fire reinsdyr, i ring rundt treet
    const lysende = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7 }); lysende.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*.45;'); };
    const sl = new THREE.Group(), syl = new THREE.CylinderGeometry(1, 1, 1, 7), br = 0x7a4a2a, mb = 0x5a351e, gv = 0xd9b98a;
    const rein = samle([[kule, br, 0, 1.25, 0, .3, .34, .72], [syl, br, 0, 1.68, .72, .13, .75, .15, .6], [kule, br, 0, 2.08, 1.02, .16, .17, .3, .25], [kule, 0xff3b30, 0, 2.03, 1.32, .07], [kule, 0xffffff, 0, 1.38, -.72, .12],
      ...[[-.16, .5, .5], [.16, .62, .2], [-.16, -.5, -.4], [.16, -.42, -.7]].map(([x, z, r]) => [syl, mb, x, .62, z + r * .3, .06, 1, .06, -r]), ...[1, -1].flatMap(q => [[syl, gv, q * .2, 2.5, .88, .03, .7, .03, -.25, 0, -q * .5], [syl, gv, q * .42, 2.75, .92, .025, .4, .025, .5, 0, q * .25], [syl, gv, q * .28, 2.6, 1.06, .025, .34, .025, .9, 0, 0]])]);
    for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(rein, lysende); r.position.set(i % 2 ? .6 : -.6, 0, 3.6 + (i >> 1) * 2.7); sl.add(r); }
    sl.add(new THREE.Mesh(samle([[eske, rød, 0, .85, 0, 1.5, .5, 2.4], [eske, rød, 0, 1.35, -1.05, 1.5, .9, .3, -.2], [eske, rød, 0, 1.2, 1.15, 1.5, .5, .2, .4], [eske, 0xffc23d, 0, 1.12, 0, 1.56, .07, 2.44], ...[1, -1].flatMap(q => [[eske, 0xffc23d, q * .6, .3, .1, .08, .08, 3.2], [eske, 0xffc23d, q * .6, .5, -.8, .07, .5, .07], [eske, 0xffc23d, q * .6, .5, .8, .07, .5, .07], [syl, 0x5a351e, q * .6, 1.2, 4.2, .02, 5.6, .02, Math.PI / 2]]),
      [kule, rød, 0, 1.55, .1, .5, .56, .45], [kule, 0xe8b796, 0, 2.22, .12, .25], [kule, 0xffffff, 0, 2.08, .24, .25, .24, .16], [kj, rød, 0, 2.62, .05, .25, .6, .25, -.25], [kule, 0xffffff, 0, 2.38, .1, .27, .07, .27], [kule, 0xffffff, 0, 2.9, -.05, .08], [kule, 0x6b4a2f, 0, 1.6, -.75, .62, .6, .42]]), lysende));
    sl.scale.setScalar(2.1); scene.add(sl);
    const hale = []; for (let i = 0; i < (kval ? 26 : 14); i++) hale.push(new THREE.Vector4());

    // lyspærene: to sett som blinker i utakt, pluss én glød rundt hver
    const pg = new THREE.IcosahedronGeometry(1, 0), sett2 = [0, 1].map(k => { const m = new THREE.MeshBasicMaterial({ fog: false }); sett(pg, m, pærer.filter((_, i) => i % 2 === k).map(([x, y, z, f, r]) => [x, y, z, r, 0, f])); return m; });
    const nP = pærer.length, nH = hale.length, gp = new Float32Array((nP + nH) * 3), gc = new Float32Array((nP + nH) * 3), gs = new Float32Array(nP + nH); pærer.forEach(([x, y, z, f, r], i) => { gp.set([x, y, z], i * 3); C.set(f); gc.set([C.r, C.g, C.b], i * 3); gs[i] = r * 9; }); for (let i = nP; i < nP + nH; i++) gs[i] = 0;
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(gp, 3)); gg.setAttribute('farge', new THREE.BufferAttribute(gc, 3)); gg.setAttribute('stor', new THREE.BufferAttribute(gs, 1));
    const gu = { hoy: { value: 700 }, tid: { value: 0 }, styrke: { value: 1 } }, glød = new THREE.Points(gg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: gu,
      vertexShader: 'attribute vec3 farge; attribute float stor; uniform float hoy,tid; varying vec3 c; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); float d=max(-p.z,.3), px=stor*hoy*projectionMatrix[1][1]*.5/d; float k=mod(float(gl_VertexID),2.)*3.14; c=farge*(.7+.3*sin(tid*2.4+k))*smoothstep(1.,4.,d)*exp(-d*.0022); gl_PointSize=clamp(px,2.,160.); gl_Position=projectionMatrix*p; }',
      fragmentShader: 'varying vec3 c; uniform float styrke; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=max(0.,1.-r); gl_FragColor=vec4(c*a*a*styrke,1.);\n#include <colorspace_fragment>\n}' })); glød.frustumCulled = false; glød.renderOrder = 4; scene.add(glød);
    let hT = 0, hN = 0;
    return {
      natt(n) { gu.styrke.value = n ? .75 : .3; gull.emissiveIntensity = n ? 1 : .55; },
      oppdater(t, dt, hoy) {
        gu.tid.value = t; gu.hoy.value = hoy; sett2.forEach((m, i) => m.color.setScalar(.82 + .3 * Math.sin(t * 2.4 + i * 3.14))); topp.rotation.y = t * .5;
        const a = t * .11, R = 118, y = 34 + Math.sin(t * .7) * 3; sl.position.set(Math.cos(a) * R, y, tz + Math.sin(a) * R); sl.rotation.set(0, -a, 0); sl.rotation.x = -Math.cos(t * .7) * .06; sl.rotation.z = .12;
        for (let i = 0; i < 4; i++) sl.children[i].position.y = Math.sin(t * 5 + i * 1.6) * .16;
        // gullstøv bak sleden
        hT += dt; if (hT > .1) { hT = 0; const h = hale[hN++ % nH]; h.set(sl.position.x + (rnd() - .5) * 3, y + rnd() * 2, sl.position.z + (rnd() - .5) * 3, 1); }
        hale.forEach((h, i) => { h.w = Math.max(0, h.w - dt / (nH * .1)); const j = nP + i; gp.set([h.x, h.y - (1 - h.w) * 3, h.z], j * 3); gc.set([1, .72, .25], j * 3); gs[j] = h.w * 3.2; });
        gg.attributes.position.needsUpdate = gg.attributes.farge.needsUpdate = gg.attributes.stor.needsUpdate = true;
      }
    };
  }
  return { pynt, stang, samle };
})();
