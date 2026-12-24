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
    return lagGeo(pos, idx);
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

  function lag(kval) {
    const g = new THREE.Group(), kasse = new THREE.Group(); g.add(kasse);
    const atlas = new THREE.TextureLoader().load(GRAFIKK.atlas); atlas.colorSpace = THREE.SRGBColorSpace; atlas.anisotropy = kval ? 8 : 2;
    const u = { uAtlas: { value: atlas }, uBrems: { value: 0 }, uLys: { value: 0 } };
    const lakk = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .42, metalness: 0, clearcoat: .7, clearcoatRoughness: .12, side: THREE.DoubleSide, envMapIntensity: 1.5 });
    lakk.onBeforeCompile = s => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL; varying vec3 vN2;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position; vN2=normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vL; varying vec3 vN2; uniform sampler2D uAtlas; uniform float uBrems, uLys; float glass=0.; vec3 lys=vec3(0.);
        vec3 hent(vec2 p){ return texture2D(uAtlas, vec2(p.x/2048., 1.-p.y/2048.)).rgb; }`)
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
        vec3 cc=cS*w.x+cT*w.y+cF*w.z; diffuseColor.rgb*=cc*1.04;
        float lum=dot(cc,vec3(.3,.6,.1)); glass=(vL.y>.92&&lum<.09)?1.:0.;
        float red=smoothstep(.1,.22,cc.r-2.2*cc.g)*step(cc.b,cc.r*.35)*step(1560.,px.x)*step(.5,vL.y);
        lys+=vec3(1.,.05,.03)*red*(.25*uLys+uBrems*2.4);
        if(nn.z>.4&&px.x<110.){ float ax=abs(vx); float l=min(distance(vec2(ax,px.y),vec2(240.,271.)),distance(vec2(ax,px.y),vec2(175.,271.))); lys+=vec3(1.,.93,.78)*smoothstep(25.,14.,l)*uLys*1.6; }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.12,glass);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=lys;');
    };
    const plate = [[186, 283], [75, 285], [44, 270], [26, 236], [20, 170], [20, 0]];
    const deler = [karosseri(), fanger(plate, 299, 358), fanger(plate.map(p => [p[0] - (p[0] > 180 ? 26 : 0), p[1]]), 358, 421, 1),
      fanger([[1560, 279], [1640, 272], [1675, 250], [1692, 200], [1698, 100], [1698, 0]].map(p => [p[0], -p[1]]), 306, 372, 0)];
    deler.forEach(d => { const m = new THREE.Mesh(d, lakk); m.castShadow = true; m.receiveShadow = !!kval; kasse.add(m); });
    const sort = new THREE.MeshStandardMaterial({ color: 0x07080a, roughness: .9 }), lilla = new THREE.MeshStandardMaterial({ color: 0x844c82, roughness: .4 });
    const boks = (w, h, d, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); kasse.add(b); return b; };
    boks(1.02, .42, 4.2, 0, .5, 0, sort); boks(1.5, .06, 2.1, 0, .3, 0, sort);
    for (const s of [1, -1]) {
      const sp = new THREE.Mesh(new THREE.SphereGeometry(.12, 12, 8), lilla); sp.scale.set(1.05, .62, .6); sp.position.set(s * .97, ly(134), lz(668)); sp.castShadow = true; kasse.add(sp);
      boks(.16, .03, .05, s * .86, ly(146), lz(664), sort);
      const e = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .22, 12, 1, true), new THREE.MeshStandardMaterial({ color: 0x99a0a6, metalness: .9, roughness: .3, side: THREE.DoubleSide })); e.rotation.x = Math.PI / 2; e.position.set(s * .585, ly(366), lz(1672)); kasse.add(e);
    }
    // hjul
    const dekk = new THREE.MeshStandardMaterial({ color: 0x0e0f11, roughness: .85 }), side = new THREE.MeshStandardMaterial({ map: atlas, roughness: .55 });
    const R = 118 * S, kapp = new THREE.CircleGeometry(R * .985, 36), uv = kapp.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (1780 + 122 + (uv.getX(i) - .5) * 236) / 2048, 1 - (1720 + 122 - (uv.getY(i) - .5) * 236) / 2048);
    const syl = new THREE.CylinderGeometry(R, R, .235, 36, 1, true); syl.rotateZ(Math.PI / 2);
    const pigg = new THREE.InstancedMesh(new THREE.BoxGeometry(.012, .012, .012), new THREE.MeshStandardMaterial({ color: 0xcfd6dc, metalness: .8, roughness: .3 }), 0);
    const hjul = [];
    for (const [X, s] of [[308, 1], [308, -1], [1300, 1], [1300, -1]]) {
      const nav = new THREE.Group(), rull = new THREE.Group(); nav.position.set(s * (355.5 - 103) * S, R, lz(X)); nav.add(rull);
      const a = new THREE.Mesh(syl, dekk); a.castShadow = true; rull.add(a);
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
    let rx = 0, rz = 0, vrx = 0, vrz = 0;
    return {
      g, kasse, hjul, u, lys,
      // t = { x, z, yaw, styr, fart, a, al, gass, brems, hb }
      sett(t, dt) {
        g.position.set(t.x, 0, t.z); g.rotation.y = t.yaw;
        // Stramt understell: lite krenging, godt dempet, ingen vugging.
        const mz = Math.max(-1, Math.min(1, (t.al || 0) / 9)) * .034, mx = Math.max(-1, Math.min(1, -(t.a || 0) / 8)) * .017;
        dt = Math.min(dt, .05); vrz += ((mz - rz) * 160 - vrz * 24) * dt; rz += vrz * dt; vrx += ((mx - rx) * 160 - vrx * 24) * dt; rx += vrx * dt;
        kasse.rotation.set(rx, 0, rz);
        for (const h of hjul) { if (h.foran) h.nav.rotation.y = t.styr; h.rull.rotation.x += (h.foran ? t.fart * Math.cos(t.vinkel || 0) : (t.hb > .5 ? 0 : t.fart * (1 + (t.spinn || 0) * .8))) * dt / R * (t.bak ? -1 : 1); }
        u.uBrems.value = Math.max(t.brems || 0, t.hb > .5 ? .8 : 0);
      }
    };
  }
  return { lag };
})();
