// Verden: himmel, is, snøkanter, skog, portal, skilt, hytte og Lysglimt.
const Verden = (() => {
  // deterministisk tilfeldighet og støy
  let fro = 26028; const rnd = () => (fro = (fro * 16807) % 2147483647) / 2147483647;
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const stoy = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
  const lerret = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
  const tekstur = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };

  const LYS = {
    skumring: { sol: 0xffc58c, solS: 3.1, him: 0xbccbe6, bak: 0x9a9cb8, himS: 1.3, topp: '#3d6fae', midt: '#9fb9dc', horis: '#f6c9a4', take: 0xb9c3dc, tett: .0029, hoyde: .23, stjerner: 0, nord: 0, sno: 0xf3f6fb },
    natt: { sol: 0x9db9ff, solS: .75, him: 0x4a6fb4, bak: 0x1b2340, himS: .75, topp: '#050a1c', midt: '#0d1c3c', horis: '#24406b', take: 0x14233f, tett: .0036, hoyde: .6, stjerner: 1, nord: 1, sno: 0xdfe8fb }
  };
  const SOL = new THREE.Vector3(-.62, 0, .55).normalize();

  // avstand til banen på grovt rutenett
  const GR = 6, GN = 200, felt = new Float32Array(GN * GN);
  const regnFelt = () => { for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) { const x = (i - GN / 2) * GR, z = (j - GN / 2) * GR; let b = 1e9; for (const p of Bane.P) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < b) b = d; } felt[j * GN + i] = Math.sqrt(b); } };
  const avst = (x, z) => { const u = Math.min(GN - 1.01, Math.max(0, x / GR + GN / 2)), v = Math.min(GN - 1.01, Math.max(0, z / GR + GN / 2)), i = u | 0, j = v | 0, f = u - i, g = v - j; return (felt[j * GN + i] * (1 - f) + felt[j * GN + i + 1] * f) * (1 - g) + (felt[(j + 1) * GN + i] * (1 - f) + felt[(j + 1) * GN + i + 1] * f) * g; };
  // inne i juletreet er det åpent, så man ser det store treet
  const inni = (x, z) => { let k = false; for (let i = 0, j = Bane.N - 1; i < Bane.N; j = i++) { const a = Bane.P[i], b = Bane.P[j]; if ((a.z > z) !== (b.z > z) && x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x) k = !k; } return k; };
  const skog = (x, z) => { if (Bane.id === 'jul') return Math.hypot(x, z) > 335 || (avst(x, z) > 22 && stoy(x * .021 + 5, z * .021) > .4 && !inni(x, z)); const i = Math.floor(x / SKOG_RUTE + 50), j = Math.floor(z / SKOG_RUTE + 50); if (i < 0 || j < 0 || i > 99 || j > 99) return true; return SKOGKART[j][i] === '#'; };
  function hoyde(x, z) {
    const d = avst(x, z), r = Math.hypot(x, z), t = Math.min(1, Math.max(0, (d - 15) / 30));
    let h = -.12 + t * (.25 + stoy(x * .03, z * .03) * 1.5 + stoy(x * .11 + 9, z * .11) * .35);
    const o = Math.max(0, r - 330); return h + Math.min(1, o / 260) ** 1.6 * (26 + 48 * stoy(x * .006 + 3, z * .006));
  }

  function lagHimmel(scene) {
    const u = { topp: { value: new THREE.Color() }, midt: { value: new THREE.Color() }, horis: { value: new THREE.Color() }, sol: { value: new THREE.Vector3() }, solF: { value: new THREE.Color() }, stj: { value: 0 }, nord: { value: 0 }, tid: { value: 0 } };
    const m = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 20), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u,
      vertexShader: 'varying vec3 v; void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 v; uniform vec3 topp,midt,horis,sol,solF; uniform float stj,nord,tid;
        float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        void main(){ vec3 d=normalize(v); float y=max(d.y,0.); float s=max(dot(d,sol),0.);
          vec3 c=mix(horis,midt,smoothstep(0.,.2,y)); c=mix(c,topp,smoothstep(.12,.75,y));
          float sk=n(vec2(d.x*4.+d.z*2.6+9.,y*26.))*.6+n(vec2(d.x*7.-d.z*11.+30.,y*60.))*.4; c=mix(c,mix(horis,vec3(1.),.35),smoothstep(.55,.95,sk)*smoothstep(.5,.06,y)*.5*(1.-nord));
          c+=solF*(pow(s,7.)*.22+pow(s,70.)*.5+pow(s,1400.)*6.)*(1.-nord*.75);
          if(stj>0.){ vec2 q=vec2(atan(d.x,d.z)*80.,d.y*130.); float r=h(floor(q)); c+=vec3(.9,.95,1.)*step(.986,r)*smoothstep(.42,.05,length(fract(q)-.5))*stj*smoothstep(.04,.3,y); }
          if(nord>0.){ float a=atan(d.x,d.z); vec2 e=normalize(d.xz+1e-4); for(int i=0;i<3;i++){ float f=float(i); float b=.2+.09*f+.07*sin(a*2.+f*2.+tid*.05)+.05*n(e*4.+vec2(tid*.06,f*7.)); float st=.55+.45*n(e*36.+vec2(f*9.,tid*.35)); float g=smoothstep(b-.018,b,y)*exp(-(y-b)*(7.+f*2.))*step(b-.02,y); c+=mix(vec3(.16,.85,.55),vec3(.55,.3,.75),smoothstep(0.,.28,y-b))*g*st*(.55-.12*f)*nord*(.5+.5*n(e*2.+vec2(f*4.,tid*.04))); } }
          gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` }));
    m.frustumCulled = false; m.renderOrder = -5; scene.add(m); return { m, u };
  }

  function isTekstur() {
    const c = lerret(512, 1024, (g, w, h) => {
      g.fillStyle = '#a9c0d6'; g.fillRect(0, 0, w, h);
      const im = g.getImageData(0, 0, w, h), d = im.data;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const v = y / h, sl = (a, b, k) => stoy(x * a + k, y * b) * (1 - v) + stoy(x * a + k, (y - h) * b + 0) * v; // sømløs på langs
        const q = sl(.018, .01, 0) * .6 + sl(.06, .03, 50) * .4, k = Math.abs(x / w - .5) * 2, sn = Math.max(0, Math.min(1, (k - .8) * 5 + (q - .5) * 1.5)), i = (y * w + x) * 4, f = (q - .5) * 52 + (hash(x, y) - .5) * 9;
        d[i] = (150 + f) * (1 - sn) + 240 * sn; d[i + 1] = (180 + f) * (1 - sn) + 245 * sn; d[i + 2] = (208 + f * .8) * (1 - sn) + 251 * sn;
      } g.putImageData(im, 0, 0);
      for (let i = 0; i < 620; i++) { const x = w * (.08 + .84 * rnd()), y = rnd() * h, l = 60 + rnd() * 380, b = (rnd() - .5) * 60; g.strokeStyle = rnd() < .62 ? `rgba(255,255,255,${.05 + rnd() * .2})` : `rgba(70,110,150,${.04 + rnd() * .13})`; g.lineWidth = .6 + rnd() * 2.2; for (const o of [0, -h, h]) { g.beginPath(); g.moveTo(x, y + o); g.quadraticCurveTo(x + b, y + l / 2 + o, x + b * .4, y + l + o); g.stroke(); } }
    });
    const t = tekstur(c); t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
  }
  function band(fra, til, n, hf, fullUV) { // bånd langs banen. hf(u, s, side) = høyde
    const pos = [], uv = [], idx = [], M = Bane.N * 2;
    for (let i = 0; i <= M; i++) { const s = (i % M) / M * Bane.LENGDE; for (let j = 0; j <= n; j++) { const u = j / n, d = fra + (til - fra) * u, p = Bane.punkt(s, d); pos.push(p.x, hf(u, s, d), p.z); uv.push(fullUV ? u : d / 6, i / M * Math.round(Bane.LENGDE / 26)); } }
    const o = til > fra; for (let i = 0; i < M; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; if (o) idx.push(a, b, a + 1, b, b + 1, a + 1); else idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  function granGeo(lag) { // snødekt gran: takkete kjegler med snø på toppen av hver krans
    const pos = [], col = [], G = [new THREE.Color(0x16302a), new THREE.Color(0x24463a)], W = new THREE.Color(0xeaf1fa), n = lag > 4 ? 11 : 6, c = new THREE.Color();
    for (let l = 0; l < lag; l++) {
      const y0 = .1 + l / lag * .78, y1 = Math.min(1, y0 + 1.75 / lag * .72 + .06), r = .235 * (1 - l / lag * .78);
      for (let i = 0; i < n; i++) {
        const a0 = (i + l * .5) / n * 6.283, a1 = (i + 1 + l * .5) / n * 6.283, am = (a0 + a1) / 2, rk = r * (.86 + .28 * hash(i, l)), ym = y0 + (y1 - y0) * .42;
        const P = (a, q, y) => [Math.cos(a) * q, y, Math.sin(a) * q], T = [0, y1, 0], A = P(a0, r * .72, y0 + .035), B = P(am, rk, y0 - .02), C = P(a1, r * .72, y0 + .035), mi = P(am, rk * .56, ym - .02);
        const t = (p, k) => { p.forEach((q, j) => { pos.push(...q); c.copy(G[(i + l) % 2]).lerp(W, k[j]); col.push(c.r, c.g, c.b); }); }, s = .5 + .5 * hash(i * 3, l + 5);
        t([T, mi, A], [.7, .95, .62 * s]); t([T, C, mi], [.7, .5 * s, .95]); t([mi, B, A], [.55 * s, 0, 0]); t([mi, C, B], [.5 * s, 0, 0]);
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
  }
  function stjerneTekstur() {
    if (Bane.id === 'jul') return tekstur(lerret(256, 256, Jul.stang));
    return tekstur(lerret(256, 256, (g, w) => {
      const r = g.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, 'rgba(255,214,120,.95)'); r.addColorStop(.25, 'rgba(249,168,0,.45)'); r.addColorStop(1, 'rgba(249,168,0,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w);
      g.translate(128, 128); g.strokeStyle = '#fff'; g.lineCap = 'round'; for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.lineWidth = 7; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -62); g.stroke(); g.lineWidth = 5; g.beginPath(); g.moveTo(-17, -56); g.lineTo(0, -38); g.lineTo(17, -56); g.moveTo(-11, -34); g.lineTo(0, -23); g.lineTo(11, -34); g.stroke(); }
    }));
  }
  const bilde = src => { const t = new THREE.TextureLoader().load(src); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

  function lag(scene, renderer, kval) {
    const jul = Bane.id === 'jul'; fro = 26028; regnFelt();
    const himmel = lagHimmel(scene);
    const sol = new THREE.DirectionalLight(0xffffff, 3), hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1);
    sol.castShadow = true; sol.shadow.mapSize.setScalar(kval > 1 ? 2048 : 1024); const k = sol.shadow.camera; k.left = k.bottom = -48; k.right = k.top = 48; k.near = 1; k.far = 260; sol.shadow.bias = -.0006; sol.shadow.normalBias = .05; scene.add(sol, sol.target, hemi);
    scene.fog = new THREE.FogExp2(0xffffff, .003);
    // snøgrunn
    const n = kval ? 210 : 130, pl = new THREE.PlaneGeometry(1300, 1300, n, n); pl.rotateX(-Math.PI / 2); const pp = pl.attributes.position; for (let i = 0; i < pp.count; i++) pp.setY(i, hoyde(pp.getX(i), pp.getZ(i))); pl.computeVertexNormals();
    const korn = tekstur(lerret(256, 256, (g, w) => { const im = g.createImageData(w, w); for (let i = 0; i < w * w; i++) { const x = i % w, y = i / w | 0, f = 128 + (hash(x, y) - .5) * 46 + (hash(x >> 2, y >> 2) - .5) * 34; im.data.set([f, f, f, 255], i * 4); } g.putImageData(im, 0, 0); }), false); korn.wrapS = korn.wrapT = THREE.RepeatWrapping; korn.anisotropy = 4;
    const snoGrunn = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .92, bumpMap: korn, bumpScale: 1.6 }), snoKant = snoGrunn.clone(); { const t = korn.clone(); t.repeat.set(160, 160); snoGrunn.bumpMap = t; }
    const grunn = new THREE.Mesh(pl, snoGrunn); grunn.receiveShadow = true; scene.add(grunn);
    // is
    const isM = new THREE.MeshStandardMaterial({ map: isTekstur(), roughness: .34, metalness: .05, envMapIntensity: .9 }), is = new THREE.Mesh(band(-Bane.HALV - .7, Bane.HALV + .7, 4, () => 0, true), isM); is.receiveShadow = true; scene.add(is);
    // snøkanter
    const prof = (u, s, d) => { const h = .75 + .85 * stoy(s * .16, d > 0 ? 3 : 40) + .3 * stoy(s * .7, d > 0 ? 8 : 60), f = u < .32 ? Math.sin(u / .32 * Math.PI / 2) : 1 - (u - .32) / .68; return -.05 + h * Math.max(0, f) ** (u < .32 ? 1 : 1.3) + .16 * (stoy(s * 1.4 + u * 9, u * 7 + (d > 0 ? 0 : 30)) - .5) * (u > .05 && u < .9 ? 1 : 0) - (u > .96 ? .35 : 0); };
    for (const s of [1, -1]) { const m = new THREE.Mesh(band(s * (Bane.HALV - .1), s * (Bane.HALV + 6), 9, prof), snoKant); m.receiveShadow = true; m.castShadow = kval > 1; scene.add(m); }

    // skog, delt i ruter så bare det man ser blir tegnet
    const naer = granGeo(7), fjern = granGeo(4), tm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, side: THREE.DoubleSide }), ruter = new Map(), tetthet = [6.6, 5.4, 4.7][kval];
    const plant = (x, z, h) => { const key = Math.floor(x / 90) + ',' + Math.floor(z / 90); if (!ruter.has(key)) ruter.set(key, []); ruter.get(key).push([x, z, h]); };
    for (let z = -520; z < 520; z += tetthet) for (let x = -520; x < 520; x += tetthet) { const u = x + (rnd() - .5) * tetthet * 1.3, v = z + (rnd() - .5) * tetthet * 1.3, r = Math.hypot(u, v), d = avst(u, v); if (r > 520 || d < 17 || !skog(u, v)) continue; if (d > 95 && rnd() < .45) continue; if (r > 400 && rnd() < .3) continue; plant(u, v, 7 + rnd() * 9 + (rnd() < .12 ? 5 : 0)); }
    // små klynger inne på sletta: gir fartsfølelse
    for (let i = 0; i < 150; i++) { const x = (rnd() - .5) * 640, z = (rnd() - .5) * 560, d = avst(x, z); if (skog(x, z) || d < 21 || (jul && Math.hypot(x, z - 30) < 48) || Math.hypot(x - Bane.P[0].x, z - Bane.P[0].z) < 60) continue; const q = 2 + rnd() * 5 | 0; for (let j = 0; j < q; j++) { const u = x + (rnd() - .5) * 13, v = z + (rnd() - .5) * 13; if (avst(u, v) > 17.5) plant(u, v, 3.5 + rnd() * 8); } }
    const mx = new THREE.Matrix4(), qt = new THREE.Quaternion(), ey = new THREE.Euler(), sk = new THREE.Vector3(), po = new THREE.Vector3(); let antall = 0;
    for (const [key, l] of ruter) {
      const [cx, cz] = key.split(',').map(v => (+v + .5) * 90), fj = avst(cx, cz) > (jul ? 42 : 85), m = new THREE.InstancedMesh(fj ? fjern : naer, tm, l.length); antall += l.length;
      l.forEach(([x, z, h], i) => { ey.set((rnd() - .5) * .05, rnd() * 6.3, (rnd() - .5) * .05); m.setMatrixAt(i, mx.compose(po.set(x, hoyde(x, z) - h * .09, z), qt.setFromEuler(ey), sk.set(h * (.9 + rnd() * .3), h, h * (.9 + rnd() * .3)))); });
      m.computeBoundingSphere(); m.castShadow = !fj; scene.add(m);
    }

    // brøytestikker
    const st = []; for (let s = 0; s < Bane.LENGDE; s += 15) for (const d of [1, -1]) st.push(Bane.punkt(s + (d > 0 ? 0 : 7.5), d * (Bane.HALV + 2.1)));
    const stikk = new THREE.InstancedMesh(new THREE.CylinderGeometry(.03, .035, 1.7, 5), new THREE.MeshStandardMaterial({ color: 0x844c82, roughness: .6 }), st.length), ref = new THREE.InstancedMesh(new THREE.CylinderGeometry(.04, .04, .2, 5), new THREE.MeshStandardMaterial({ color: 0xf9a800, emissive: 0xf9a800, emissiveIntensity: .35 }), st.length);
    st.forEach((p, i) => { ey.set((rnd() - .5) * .16, 0, (rnd() - .5) * .16); qt.setFromEuler(ey); stikk.setMatrixAt(i, mx.compose(po.set(p.x, 1.5, p.z), qt, sk.set(1, 1, 1))); ref.setMatrixAt(i, mx.compose(po.set(p.x, 2.2, p.z), qt, sk)); }); stikk.frustumCulled = ref.frustumCulled = false; stikk.castShadow = kval > 1; scene.add(stikk, ref);

    // pilskilt i yttersving
    const pil = snu => tekstur(lerret(512, 160, (g, w, h) => { g.fillStyle = '#844C82'; g.fillRect(0, 0, w, h); g.strokeStyle = '#F5F6F3'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16); g.lineWidth = 26; g.lineJoin = 'miter'; for (let i = 0; i < 4; i++) { const x = 100 + i * 100, k = snu ? 26 : -26; g.beginPath(); g.moveTo(x + k, 36); g.lineTo(x - k, 80); g.lineTo(x + k, 124); g.stroke(); } }));
    const pilV = new THREE.MeshStandardMaterial({ map: pil(true), roughness: .6 }), pilH = new THREE.MeshStandardMaterial({ map: pil(false), roughness: .6 }), hvit = new THREE.MeshStandardMaterial({ color: 0xf5f6f3, roughness: .6 }), tre = new THREE.MeshStandardMaterial({ color: 0x6b4a35, roughness: .9 });
    const tavle = (w, h, front, bunn = 1.0) => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .08), [hvit, hvit, hvit, hvit, front, hvit]); m.position.y = bunn + h / 2; m.castShadow = true; g.add(m); for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.1, bunn + h, .1), tre); p.position.set(s * w * .4, (bunn + h) / 2, -.08); g.add(p); } return g; };
    const svinger = []; Bane.LYSGLIMT.forEach((l, i) => { if (i % 3 === 1) svinger.push(l); });
    svinger.forEach(l => { for (const o of [-6, 9]) { const v = Bane.punkt(l.s).k > 0, p = Bane.punkt(l.s + o, (v ? -1 : 1) * (Bane.HALV + 4.2)), t = tavle(3.4, 1.05, v ? pilV : pilH, 1.1); t.position.set(p.x, 0, p.z); const c = Bane.punkt(l.s + o - 16); t.lookAt(c.x, 0, c.z); scene.add(t); } });

    // reklameskilt for prosjektet selv
    const skilt = (img, bg, w, h, f) => { const c = lerret(1024, Math.round(1024 * h / w), g => { g.fillStyle = bg; g.fillRect(0, 0, 1024, 1024); }), t = tekstur(c), i = new Image(); i.onload = () => { const g = c.getContext('2d'), b = Math.min(1024 * f / i.width, c.height * .8 / i.height); g.drawImage(i, 512 - i.width * b / 2, c.height / 2 - i.height * b / 2, i.width * b, i.height * b); t.needsUpdate = true; }; i.src = img; t.anisotropy = 4; return new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: .32, roughness: .55 }); };
    const mL = skilt(GRAFIKK.logo, '#844C82', 7, 2, .8), mG = skilt(GRAFIKK.lysglimt, '#3B83BD', 7, 2, .8);
    for (const [s, d, m] of [[95, 1, mL], [180, -1, mG], [470, 1, mG], [900, -1, mL], [1290, 1, mG], [1700, -1, mL], [2120, 1, mL], [2480, -1, mG]]) { if (s > Bane.LENGDE - 60) continue; const p = Bane.punkt(s, d * (Bane.HALV + 5.2)), t = tavle(7, 2, m, .9), c = Bane.punkt(s - 34, 0); t.position.set(p.x, 0, p.z); t.lookAt(c.x, 0, c.z); scene.add(t); }

    // startportal
    const portal = new THREE.Group(), P0 = Bane.punkt(12), blaa = new THREE.MeshStandardMaterial({ color: 0x3b83bd, roughness: .5 }), lil = new THREE.MeshStandardMaterial({ color: 0x844c82, emissive: 0x844c82, emissiveIntensity: .28, roughness: .5 }), B = Bane.HALV + 1.6;
    for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.1, 6.4, 1.1), lil); b.position.set(s * B, 3.2, 0); b.castShadow = true; portal.add(b); const f = new THREE.Mesh(new THREE.BoxGeometry(1.5, .5, 1.5), blaa); f.position.set(s * B, .25, 0); portal.add(f); }
    const mP = skilt(GRAFIKK.elsa, '#844C82', 2 * B + 1.1, 2.3, .34), bj = new THREE.Mesh(new THREE.BoxGeometry(2 * B + 1.1, 2.3, .9), [lil, lil, hvit, lil, mP, mP]); bj.position.y = 6.3; bj.castShadow = true; portal.add(bj);
    const lampe = [0, 1, 2].map(i => { const m = new THREE.Mesh(new THREE.SphereGeometry(.24, 14, 10), new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0x000000 })); m.position.set((1 - i) * .8, 4.85, -.3); portal.add(m); return m.material; });
    portal.position.set(P0.x, 0, P0.z); portal.rotation.y = Math.atan2(P0.tx, P0.tz) + Math.PI; scene.add(portal);
    const ruteT = tekstur(lerret(256, 32, g => { for (let i = 0; i < 32; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#F5F6F3' : '#844C82'; g.fillRect(i * 8, j * 8, 8, 8); } })), linje = new THREE.Mesh(new THREE.PlaneGeometry(2 * Bane.HALV, 2.1), new THREE.MeshStandardMaterial({ map: ruteT, transparent: true, opacity: .8, roughness: .4, polygonOffset: true, polygonOffsetFactor: -2 })); linje.rotation.set(-Math.PI / 2, 0, 0); { const h = new THREE.Group(); h.add(linje); h.position.set(P0.x, .012, P0.z); h.rotation.y = Math.atan2(P0.tx, P0.tz); linje.receiveShadow = true; scene.add(h); }

    // depot: varmestue, bålpanne og folk
    const side = avst(Bane.punkt(20, 40).x, Bane.punkt(20, 40).z) > avst(Bane.punkt(20, -40).x, Bane.punkt(20, -40).z) ? 1 : -1, D = Bane.punkt(30, side * (Bane.HALV + 15)), dep = new THREE.Group(); dep.position.set(D.x, 0, D.z); dep.lookAt(Bane.punkt(26).x, 0, Bane.punkt(26).z);
    const flate = new THREE.Mesh(new THREE.CylinderGeometry(15, 19, .5, 28), snoKant); flate.position.y = -.05; flate.receiveShadow = true; dep.add(flate);
    const vegg = new THREE.MeshStandardMaterial({ color: 0x8c2f2b, roughness: .85 }), taks = new THREE.MeshStandardMaterial({ color: 0xf4f7fb, roughness: .9 }), vindu = new THREE.MeshStandardMaterial({ color: 0xffd58a, emissive: 0xffb648, emissiveIntensity: 1.1 });
    const bx = (w, h, d, x, y, z, m, p = dep) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; p.add(b); return b; };
    bx(7, 2.7, 4.4, -3, 1.55, -5, vegg); for (const s of [-1, 1]) { const t = bx(7.8, .34, 3.1, -3, 3.55, -5 + s * 1.28, taks); t.rotation.x = s * .55; } bx(1, 2, .1, -1, 1.2, -2.77, hvit); for (const x of [-5.4, -3.6]) { bx(1.2, 1, .1, x, 1.75, -2.78, hvit); bx(1, .8, .12, x, 1.75, -2.76, vindu); }
    { const gv = new THREE.Shape([new THREE.Vector2(-2.2, 0), new THREE.Vector2(2.2, 0), new THREE.Vector2(0, 1.4)]), ge = new THREE.ExtrudeGeometry(gv, { depth: 6.9, bevelEnabled: false }), m = new THREE.Mesh(ge, vegg); m.rotation.y = Math.PI / 2; m.position.set(-6.45, 2.9, -5); dep.add(m); }
    const baal = new THREE.Mesh(new THREE.ConeGeometry(.35, 1, 7), new THREE.MeshBasicMaterial({ color: 0xffa02e })); baal.position.set(3.5, .95, 1); dep.add(baal); const pan = new THREE.Mesh(new THREE.CylinderGeometry(.6, .35, .35, 12), new THREE.MeshStandardMaterial({ color: 0x1b1b1e })); pan.position.set(3.5, .5, 1); dep.add(pan);
    const glo = new THREE.PointLight(0xff9a3c, 14, 22, 1.6); glo.position.set(3.5, 1.7, 1); dep.add(glo);
    const jakker = [0x844c82, 0x3b83bd, 0xf9a800, 0xc8452f, 0x2c5f57, 0xf0f2f4], folk = [];
    const kr = new THREE.CapsuleGeometry(.24, .62, 3, 9), ho = new THREE.SphereGeometry(.155, 12, 9), lu = new THREE.SphereGeometry(.17, 12, 6, 0, 6.3, 0, 1.6), du = new THREE.SphereGeometry(.07, 8, 6), nl = new THREE.ConeGeometry(.18, .6, 10), arm = new THREE.CapsuleGeometry(.07, .42, 2, 6); arm.translate(0, .24, 0); const hud = new THREE.MeshStandardMaterial({ color: 0xe8b796, roughness: .8 }), bukse = new THREE.MeshStandardMaterial({ color: 0x232733, roughness: .9 });
    for (let i = 0; i < (kval ? 16 : 9); i++) { const f = new THREE.Group(), jm = new THREE.MeshStandardMaterial({ color: jakker[i % 6], roughness: .8 }), lm = new THREE.MeshStandardMaterial({ color: jul ? 0xc8242f : jakker[(i * 5 + 2) % 6], roughness: .9 }); const del = (g, m, y, x = 0) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, 0); q.castShadow = true; f.add(q); return q; }; del(new THREE.CapsuleGeometry(.17, .5, 3, 8), bukse, .42); del(kr, jm, 1.05); del(ho, hud, 1.63); if (jul) { del(nl, lm, 1.98); del(du, hvit, 2.28); } else { del(lu, lm, 1.66); del(du, hvit, 1.86); } const a = del(arm, jm, 1.3, .24), b = del(arm, jm, 1.3, -.24); f.position.set(-9 + i * 1.25 + rnd() * .5, .2, 5.2 + rnd() * 2.6 - (i % 3) * .5); const st = .78 + rnd() * .28; f.scale.setScalar(st); dep.add(f); folk.push({ f, a, b, t: rnd() * 6 }); }
    scene.add(dep);

    // et ekorn som følger med fra et pilskilt
    { const e = new THREE.Group(), br = new THREE.MeshStandardMaterial({ color: 0x9c4a22, roughness: .9 }), ly = new THREE.MeshStandardMaterial({ color: 0xf3e2cf, roughness: .9 }), sv = new THREE.MeshBasicMaterial({ color: 0x0b0b0b }), k = (r, x, y, z, m, a = 1, b = 1, c = 1) => { const q = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 9), m); q.position.set(x, y, z); q.scale.set(a, b, c); q.castShadow = true; e.add(q); }; k(.16, 0, .17, 0, br, 1, 1.25, 1); k(.12, 0, .16, .06, ly, .8, 1.1, 1); k(.115, 0, .42, .06, br); k(.05, 0, .39, .16, ly); k(.018, 0, .4, .205, sv); for (const s of [-1, 1]) { k(.022, s * .06, .45, .14, sv); k(.035, s * .07, .54, .03, br, .7, 1.7, .6); k(.035, s * .07, .22, .15, br, 1, 1, 1.6); } k(.12, 0, .2, -.2, br, .8, 1.4, .8); k(.13, 0, .42, -.24, br, .8, 1.3, .9); k(.09, 0, .58, -.18, br); const l = svinger[2], v = Bane.punkt(l.s).k > 0, p = Bane.punkt(l.s + 9, (v ? -1 : 1) * (Bane.HALV + 4.2)); e.position.set(p.x, 2.15, p.z); const c = Bane.punkt(l.s - 8); e.lookAt(c.x, 2.15, c.z); e.scale.setScalar(1.25); scene.add(e); }

    // fjern skogkant
    for (const [r, h, f, o] of [[640, 90, .5, 0], [900, 150, .75, 7]]) { const c = lerret(2048, 256, (g, w, H) => { for (let x = 0; x < w; x += 3) { const b = H * (.46 - .25 * stoy(x / w * 14, o) * (x < w - 120 ? 1 : (w - x) / 120) - .1 * stoy(x / w * 60, o + 4)), t = 9 + rnd() * 16; g.fillStyle = `rgb(${f * 90 + rnd() * 22 | 0},${f * 104 + rnd() * 22 | 0},${f * 130 + rnd() * 22 | 0})`; g.beginPath(); g.moveTo(x - 6, b + t + 6); g.lineTo(x, b - t * .5); g.lineTo(x + 6, b + t + 6); g.fill(); g.fillRect(x - 3, b + t, 7, H); } }), t = tekstur(c); t.wrapS = THREE.RepeatWrapping; t.repeat.x = 3; const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 64, 1, true), new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.BackSide, depthWrite: false })); m.position.y = h * .3; m.renderOrder = -4 + (r < 700 ? .5 : 0); scene.add(m); (scene.userData.fjell ||= []).push(m); }

    // Lysglimt
    const sT = stjerneTekstur(), lys = Bane.LYSGLIMT.map((l, i) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: sT, transparent: true, depthWrite: false, fog: false })); m.position.set(l.x, 1.15, l.z); m.scale.setScalar(2.3); scene.add(m); return { ...l, m, tatt: false, i }; });

    const pynt = jul ? Jul.pynt({ scene, kval, hoyde, rnd, granGeo, svinger }) : null;

    const snomann = Snomann.lag(scene); snomann.nullstill();

    const pm = new THREE.PMREMGenerator(renderer);
    function settLys(navn) {
      const L = LYS[navn], el = L.hoyde; sol.color.set(L.sol); sol.intensity = L.solS; hemi.color.set(L.him); hemi.groundColor.set(L.bak); hemi.intensity = L.himS;
      const d = SOL.clone().multiplyScalar(Math.cos(el)); d.y = Math.sin(el); sol.userData.dir = d;
      const u = himmel.u; u.topp.value.set(L.topp); u.midt.value.set(L.midt); u.horis.value.set(L.horis); u.sol.value.copy(d); u.solF.value.set(L.sol); u.stj.value = L.stjerner; u.nord.value = L.nord;
      scene.fog.color.set(L.take); scene.fog.density = L.tett; for (const m of [snoGrunn, snoKant]) m.color.set(L.sno); glo.intensity = navn === 'natt' ? 45 : 14; ref.material.emissiveIntensity = navn === 'natt' ? 1.1 : .35;
      scene.userData.fjell.forEach((m, i) => m.material.color.set(navn === 'natt' ? (i ? 0x3a4f7a : 0x22304f) : (i ? 0xffffff : 0xdfe3f0)));
      const s2 = new THREE.Scene(), h2 = himmel.m.clone(); s2.add(h2); const b = new THREE.Mesh(new THREE.CircleGeometry(1400, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(L.take).multiplyScalar(.8) })); b.rotation.x = -Math.PI / 2; b.position.y = -20; s2.add(b);
      if (scene.environment) scene.environment.dispose(); scene.environment = pm.fromScene(s2, .02, 1, 3000).texture; scene.environmentIntensity = navn === 'natt' ? .8 : .55; api.lys = navn; pynt?.natt(navn === 'natt');
    }
    const api = {
      sol, himmel, lampe, lysglimt: lys, snomann, stjerne: sT, antall, hoyde, avst, settLys, folk, lys: '',
      oppdater(t, dt, fokus, kam, jubel, hoy) {
        pynt?.oppdater(t, dt, hoy); snomann.oppdater(t, dt);
        himmel.m.position.copy(kam.position); himmel.u.tid.value = t; scene.userData.fjell.forEach(m => { m.position.x = kam.position.x * .6; m.position.z = kam.position.z * .6; });
        const d = sol.userData.dir, st = 96 / sol.shadow.mapSize.x; const fx = Math.round(fokus.x / st) * st, fz = Math.round(fokus.z / st) * st; sol.target.position.set(fx, 0, fz); sol.position.set(fx + d.x * 120, d.y * 120, fz + d.z * 120);
        lys.forEach((l, i) => { if (l.tatt) { if (l.m.visible) { l.m.scale.addScalar(dt * 14); l.m.material.opacity -= dt * 3.2; if (l.m.material.opacity <= 0) l.m.visible = false; } } else { l.m.position.y = 1.15 + Math.sin(t * 2.2 + i) * .13; l.m.material.rotation = Math.sin(t * .9 + i) * .3; } });
        folk.forEach(q => { const j = jubel ? 1 : .25; q.a.rotation.z = -(.5 + 2.1 * j + Math.sin(t * 9 + q.t) * .35 * j); q.b.rotation.z = -q.a.rotation.z; q.f.position.y = .2 + Math.max(0, Math.sin(t * 7 + q.t)) * .16 * j; }); baal.scale.set(1 + Math.sin(t * 17) * .12, 1 + Math.sin(t * 13 + 1) * .2, 1);
      },
      // frigjør skjermminnet når man bytter bane. Bilen og effektene er flyttet ut først.
      fjern() { const sett = new Set(); scene.traverse(o => { if (o.geometry) sett.add(o.geometry); for (const m of [].concat(o.material || [])) { sett.add(m); for (const k in m) if (m[k]?.isTexture) sett.add(m[k]); } if (o.isInstancedMesh) o.dispose(); }); sett.forEach(q => q.dispose()); scene.environment?.dispose(); sol.shadow.map?.dispose(); pm.dispose(); },
      nullstill() { snomann.nullstill(); lys.forEach(l => { l.tatt = false; l.m.visible = true; l.m.material.opacity = 1; l.m.scale.setScalar(2.3); }); }
    };
    return api;
  }
  return { lag };
})();
