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
  // gavepakka som samles på Santas Workshop
  function gave(g, w) {
    const r = g.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, 'rgba(255,214,120,.9)'); r.addColorStop(.3, 'rgba(255,120,90,.4)'); r.addColorStop(1, 'rgba(255,120,90,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w);
    g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.lineWidth = 9; g.fillStyle = '#c8242f'; g.beginPath(); g.roundRect(68, 104, 120, 98, 9); g.fill(); g.stroke(); g.fillStyle = '#e0323d'; g.beginPath(); g.roundRect(58, 82, 140, 36, 8); g.fill(); g.stroke();
    g.fillStyle = '#ffc23d'; g.fillRect(116, 82, 24, 120); g.fillRect(68, 150, 120, 16);
    g.strokeStyle = '#ffc23d'; g.lineWidth = 13; g.lineCap = 'round'; g.beginPath(); g.moveTo(128, 82); g.bezierCurveTo(70, 20, 60, 84, 128, 82); g.bezierCurveTo(186, 20, 196, 84, 128, 82); g.stroke();
  }
  function pynt(v) {
    const { scene, kval, hoyde, rnd } = v, mx = new THREE.Matrix4(), qt = new THREE.Quaternion(), ey = new THREE.Euler(), po = new THREE.Vector3(), sk = new THREE.Vector3(), C = new THREE.Color();
    const FARGE = [0xff3b30, 0xffc23d, 0x2fd06b, 0x4aa8ff, 0xff7ad0], pærer = [];
    const lys = (x, y, z, f, r = .1) => pærer.push([x, y, z, f, r]);
    const sett = (geo, mat, l, skygge) => { const m = new THREE.InstancedMesh(geo, mat, l.length); l.forEach(([x, y, z, s, ry = 0, f, rz = 0], i) => { m.setMatrixAt(i, mx.compose(po.set(x, y, z), qt.setFromEuler(ey.set(0, ry, rz)), Array.isArray(s) ? sk.set(...s) : sk.setScalar(s))); if (f !== undefined) m.setColorAt(i, C.set(f)); }); m.castShadow = !!skygge; m.frustumCulled = false; scene.add(m); return m; };
    const farget = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7 }), ens = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .55 });

    // lyslenker mellom stolper langs begge sider
    const stolper = [], steg = Bane.LENGDE / Math.round(Bane.LENGDE / 16), D = Bane.HALV + 2.7, ledd = kval ? 7 : 5;
    const ledning = [], tangent = [], indeks = [], mellom = [];
    for (const d of [1, -1]) for (let i = 0, s = 0; s < Bane.LENGDE - 1; s += steg, i++) {
      const a = Bane.punkt(s, d * D), b = Bane.punkt(s + steg, d * D); stolper.push([a.x, 1.9, a.z, 1]);
      const dx = b.x - a.x, dz = b.z - a.z;
      for (let j = 0; j <= 2 * ledd; j++) {
        const f = j / (2 * ledd), x = a.x + dx * f, y = 3.8 - 3.4 * f * (1 - f), z = a.z + dz * f, k = ledning.length / 3;
        for (let h = 0; h < 2; h++) { ledning.push(x, y, z); tangent.push(dx, 3.4 * (2 * f - 1), dz); }
        if (j) indeks.push(k - 2, k - 1, k, k, k - 1, k + 1);
        if (j % 2) { lys(x, y - .14, z, FARGE[(i * ledd + (j >> 1)) % 5], .1); mellom.push(dx / ledd, 0, dz / ledd); }
      }
    }
    sett(new THREE.CylinderGeometry(.05, .07, 3.9, 6), new THREE.MeshStandardMaterial({ color: 0x1f4a38, roughness: .8 }), stolper, kval > 1);

    // Bånd på tvers av tangenten i skjermplanet, med myk kant og minst 1,4 piksler bredde.
    const nL = pærer.length, gu = { hoy: { value: 700 }, tid: { value: 0 }, styrke: { value: 1 } };
    const lg = new THREE.BufferGeometry(); lg.setIndex(indeks); lg.setAttribute('position', new THREE.Float32BufferAttribute(ledning, 3)); lg.setAttribute('tangentL', new THREE.Float32BufferAttribute(tangent, 3));
    const tråd = new THREE.Mesh(lg, new THREE.ShaderMaterial({ uniforms: gu, transparent: true, side: THREE.DoubleSide, forceSinglePass: true, depthWrite: false,
      vertexShader: `attribute vec3 tangentL; uniform float hoy; varying vec3 kant;
        void main(){
          vec4 p=modelViewMatrix*vec4(position,1.);
          vec3 t=mat3(modelViewMatrix)*tangentL;
          vec2 v=t.xy*(-p.z)+p.xy*t.z;
          float d=max(-p.z,.15), skala=hoy*projectionMatrix[1][1]*.5/d;
          float b=max(.7,.017*skala), side=mod(float(gl_VertexID),2.)*2.-1.;
          kant=vec3(side*(b+.5),b,1.-smoothstep(60.,140.,length(p.xyz)));
          p.xy+=vec2(-v.y,v.x)/max(length(v),.001)*kant.x/skala;
          gl_Position=projectionMatrix*p;
        }`,
      fragmentShader: `uniform float styrke; varying vec3 kant;
        void main(){
          vec3 f=styrke>.5 ? vec3(.53,.65,.72) : vec3(.16,.25,.28);
          gl_FragColor=vec4(f,clamp(kant.y+.5-abs(kant.x),0.,1.)*kant.z*.9);
        }` }));
    tråd.renderOrder = 3; scene.add(tråd);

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
    if (Bane.id === 'verksted') { // nissens verksted midt inne i stjerna
      const W = new THREE.Group(), rod = 0xa3222e, mork = 0x7d1822, sno = 0xf4f7fb, tre = 0x4a2c1c, syl = new THREE.CylinderGeometry(1, 1, 1, 10), kj4 = new THREE.ConeGeometry(1, 1, 4), D = [];
      D.push([eske, rod, 0, 4.5, 0, 30, 9, 14], [eske, sno, 0, 9.2, 0, 31.6, 10.6, 10.6, Math.PI / 4], [eske, mork, -10, 9, 1, 7.5, 18, 7.5], [kj4, sno, -10, 21.6, 1, 6.6, 7.4, 6.6, 0, Math.PI / 4], [eske, 0x6b3a2e, 8, 15.5, -2, 2.4, 6, 2.4], [eske, sno, 8, 18.7, -2, 3, .6, 3],
        [eske, tre, 3, 2.6, 7.1, 4.4, 5.2, .5], [eske, 0xffc23d, 3, 5.5, 7.15, 5.4, .6, .5], [eske, sno, 0, .25, 9.5, 34, .5, 6], [eske, 0x1f4a38, 3, 7.9, 7.2, 15, 2.8, .4]);
      for (const x of [.4, 5.6]) for (let i = 0; i < 7; i++) D.push([syl, i % 2 ? 0xf5f6f3 : 0xc8242f, x, .45 + i * .8, 8.2, .42, .8, .42]);
      for (const x of [-10, 16]) D.push([kule, sno, x, .7, 10.5, 1.5, 1.1, 1.5], [kule, sno, x + 1.6, .5, 11.4, 1, .8, 1]);
      const hus = new THREE.Mesh(samle(D), farget); hus.castShadow = hus.receiveShadow = true; W.add(hus);
      const lysM = new THREE.MeshStandardMaterial({ color: 0xffd58a, emissive: 0xffb648, emissiveIntensity: 1.7, roughness: .5 }), vin = [];
      for (const x of [-4, 10, 13.5]) vin.push([eske, 0xffffff, x - (x > 9 ? 0 : 0), 4.2, 7.02, 2.3, 2.8, .2]); for (const x of [-13, -8.5, -4, .5, 5, 9.5, 13]) vin.push([eske, 0xffffff, x, 4.4, -7.02, 2.3, 2.8, .2]);
      vin.push([eske, 0xffffff, -10, 7, 4.78, 2.2, 3, .2], [eske, 0xffffff, -10, 13.5, 4.78, 2.2, 3, .2], [syl, 0xffffff, 15.02, 5, 0, 1.6, .2, 1.6, 0, 0, Math.PI / 2], [syl, 0xffffff, -15.02, 5, -2, 1.6, .2, 1.6, 0, 0, Math.PI / 2]);
      W.add(new THREE.Mesh(samle(vin), lysM));
      const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 192; const sg = cv.getContext('2d'), tx2 = new THREE.CanvasTexture(cv); tx2.colorSpace = THREE.SRGBColorSpace;
      const skriv = () => { sg.fillStyle = '#17382b'; sg.fillRect(0, 0, 1024, 192); sg.strokeStyle = '#ffc23d'; sg.lineWidth = 10; sg.strokeRect(9, 9, 1006, 174); sg.fillStyle = '#ffd98a'; sg.font = "italic 900 118px 'Barlow Condensed', sans-serif"; sg.textAlign = 'center'; sg.textBaseline = 'middle'; sg.fillText('SANTAS WORKSHOP', 512, 102); tx2.needsUpdate = true; };
      skriv(); document.fonts?.load("italic 900 118px 'Barlow Condensed'").then(skriv, () => { });
      const skilt = new THREE.Mesh(new THREE.PlaneGeometry(14.4, 2.5), new THREE.MeshStandardMaterial({ map: tx2, emissiveMap: tx2, emissive: 0xffffff, emissiveIntensity: .9, roughness: .6 })); skilt.position.set(3, 7.9, 7.42); W.add(skilt);
      const varme = new THREE.PointLight(0xffb060, 60, 60, 1.6); varme.position.set(3, 6, 14); W.add(varme);
      W.position.set(-36, Math.max(0, hoyde(-36, -34)) - .1, -34); W.rotation.y = Math.PI * 1.08; scene.add(W);
      for (const [dx, dz] of [[-14, -22], [10, -26], [22, -12], [-26, -8]]) haug(-36 + dx, -34 + dz, 9, 4, 2.2);
      for (let i = 0; i <= 14; i++) for (const z of [-7.3, 7.3]) { const q = new THREE.Vector3(-15 + i * 30 / 14, 9.2, z).applyAxisAngle(new THREE.Vector3(0, 1, 0), W.rotation.y); lys(W.position.x + q.x, W.position.y + q.y, W.position.z + q.z, FARGE[i % 5], .16); }
    }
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

    // Kjernen og gløden tegnes i samme punkt. Først lenkene, så buene, treet og til slutt gullstøvet.
    const nP = pærer.length, nH = hale.length, gp = new Float32Array((nP + nH) * 3), gc = new Float32Array((nP + nH) * 3), gs = new Float32Array(nP + nH); pærer.forEach(([x, y, z, f, r], i) => { gp.set([x, y, z], i * 3); C.set(f); gc.set([C.r, C.g, C.b], i * 3); gs[i] = r * 9; }); for (let i = nP; i < nP + nH; i++) gs[i] = 0;
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(gp, 3)); gg.setAttribute('farge', new THREE.BufferAttribute(gc, 3)); gg.setAttribute('stor', new THREE.BufferAttribute(gs, 1));
    const gm = new Float32Array(gp.length); gm.set(mellom); gg.setAttribute('mellom', new THREE.BufferAttribute(gm, 3));
    // Premultiplisert alfa gir dekkende kjerner og additiv glød (alfa null).
    const glød = new THREE.Points(gg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, uniforms: gu,
      vertexShader: `attribute vec3 farge,mellom; attribute float stor; uniform float hoy,tid;
        varying vec3 c,kjerne; varying vec4 form;
        void main(){
          vec4 p=modelViewMatrix*vec4(position,1.);
          float d=max(-p.z,.3), skala=hoy*projectionMatrix[1][1]*.5/d, px=stor*skala;
          float blink=sin(tid*2.4+mod(float(gl_VertexID),2.)*3.14);
          kjerne=farge*(.82+.3*blink); c=farge*(.7+.3*blink);
          if(gl_VertexID<${nL}){
            // Plass i piksler mellom lysene sett langs lenken.
            vec3 v=mat3(modelViewMatrix)*mellom;
            float rom=length(v.xy*d+p.xy*v.z)*skala/(d+abs(v.z));
            float avst=length(p.xyz), r=clamp(px/9.,1.3,28.);
            float synlig=smoothstep(.5,2.5,avst)*(1.-smoothstep(110.,260.,avst))*smoothstep(.5,2.*r+1.,rom);
            float halo=(1.-smoothstep(60.,170.,avst))*smoothstep(2.5*r,5.*r,rom);
            gl_PointSize=2.*r*(2.+2.2*halo)+1.;
            form=vec4(gl_PointSize,r,synlig,halo*(.7+.3*blink));
            if(synlig<=0.){ gl_Position=vec4(2.,0.,0.,1.); return; }
          }else{
            c*=smoothstep(1.,4.,d)*exp(-d*.0022);
            gl_PointSize=clamp(px,2.,160.);
            form=vec4(gl_PointSize,gl_VertexID<${nP} ? min(px*.1,79.) : 0.,-1.,0.);
          }
          gl_Position=projectionMatrix*p;
        }`,
      fragmentShader: `uniform float styrke; varying vec3 c,kjerne; varying vec4 form;
        void main(){
          vec2 q=(gl_PointCoord-.5)*form.x;
          float r=length(q), a=clamp(form.y+.5-r,0.,1.);
          if(form.z>=0.){
            float sokkel=clamp(.38*form.y+.5-abs(q.x),0.,1.)*clamp(.5-abs(q.y+1.18*form.y)+.46*form.y,0.,1.);
            float g=max(0.,1.-r/(4.2*form.y));
            vec3 f=linearToOutputTexel(vec4(kjerne,1.)).rgb;
            vec3 lys=mix(f,vec3(1.),.32*max(0.,1.-r/form.y))*a;
            lys+=vec3(.16,.21,.23)*sokkel*(1.-a)+f*g*g*styrke*1.25*form.w*(1.-a);
            gl_FragColor=vec4(lys,a+sokkel*(1.-a))*form.z;
          }else{
            float g=max(0.,1.-2.*r/form.x);
            gl_FragColor=linearToOutputTexel(vec4(c*g*g*styrke,0.));
            if(form.y>0. && a>0.) gl_FragColor+=vec4(linearToOutputTexel(vec4(kjerne,1.)).rgb,1.)*a;
          }
        }` })); glød.frustumCulled = false; glød.renderOrder = 4; scene.add(glød);
    let hT = 0, hN = 0;
    return {
      natt(n) { gu.styrke.value = n ? .75 : .3; gull.emissiveIntensity = n ? 1 : .55; },
      oppdater(t, dt, hoy) {
        gu.tid.value = t; gu.hoy.value = hoy; topp.rotation.y = t * .5;
        const a = t * .11, R = 118, y = 34 + Math.sin(t * .7) * 3; sl.position.set(Math.cos(a) * R, y, tz + Math.sin(a) * R); sl.rotation.set(0, -a, 0); sl.rotation.x = -Math.cos(t * .7) * .06; sl.rotation.z = .12;
        for (let i = 0; i < 4; i++) sl.children[i].position.y = Math.sin(t * 5 + i * 1.6) * .16;
        // gullstøv bak sleden
        hT += dt; if (hT > .1) { hT = 0; const h = hale[hN++ % nH]; h.set(sl.position.x + (rnd() - .5) * 3, y + rnd() * 2, sl.position.z + (rnd() - .5) * 3, 1); }
        hale.forEach((h, i) => { h.w = Math.max(0, h.w - dt / (nH * .1)); const j = nP + i; gp.set([h.x, h.y - (1 - h.w) * 3, h.z], j * 3); gc.set([1, .72, .25], j * 3); gs[j] = h.w * 3.2; });
        gg.attributes.position.needsUpdate = gg.attributes.farge.needsUpdate = gg.attributes.stor.needsUpdate = true;
      }
    };
  }
  return { pynt, stang, gave, samle };
})();
