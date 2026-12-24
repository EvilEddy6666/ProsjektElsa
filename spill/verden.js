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
    grotte: { sol: 0x9fd8ff, solS: .55, him: 0x58a8d8, bak: 0x123a5c, himS: 1.25, topp: '#02060f', midt: '#041225', horis: '#0a2a45', take: 0x0a2338, tett: .0075, hoyde: 1.25, stjerner: 0, nord: 0, sno: 0xbfe2f5 },
    bord: { sol: 0xffd9a0, solS: 2.3, him: 0xd9d0ff, bak: 0x7a5a6a, himS: 1.1, topp: '#060624', midt: '#15104a', horis: '#3a2a78', take: 0x2a2150, tett: .0011, hoyde: .95, stjerner: 1, nord: 1, sno: 0xfff6ea },
    natt: { sol: 0x9db9ff, solS: .75, him: 0x4a6fb4, bak: 0x1b2340, himS: .75, topp: '#050a1c', midt: '#0d1c3c', horis: '#24406b', take: 0x14233f, tett: .0036, hoyde: .6, stjerner: 1, nord: 1, sno: 0xdfe8fb }
  };
  const SOL = new THREE.Vector3(-.62, 0, .55).normalize();

  // avstand til banen på grovt rutenett
  const GR = 6, GN = 200, felt = new Float32Array(GN * GN);
  const regnFelt = () => { for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) { const x = (i - GN / 2) * GR, z = (j - GN / 2) * GR; let b = 1e9; for (const p of Bane.P) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < b) b = d; } felt[j * GN + i] = Math.sqrt(b); } };
  const avst = (x, z) => { const u = Math.min(GN - 1.01, Math.max(0, x / GR + GN / 2)), v = Math.min(GN - 1.01, Math.max(0, z / GR + GN / 2)), i = u | 0, j = v | 0, f = u - i, g = v - j; return (felt[j * GN + i] * (1 - f) + felt[j * GN + i + 1] * f) * (1 - g) + (felt[(j + 1) * GN + i] * (1 - f) + felt[(j + 1) * GN + i + 1] * f) * g; };
  // inne i juletreet er det åpent, så man ser det store treet
  const inni = (x, z) => { let k = false; for (let i = 0, j = Bane.N - 1; i < Bane.N; j = i++) { const a = Bane.P[i], b = Bane.P[j]; if ((a.z > z) !== (b.z > z) && x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x) k = !k; } return k; };
  const skog = (x, z) => { if (Bane.inne) return false; if (Bane.aapen) return Math.hypot(x, z + 115) > 312; if (Bane.id !== 'is') return Math.hypot(x, z) > 335 || (avst(x, z) > 22 && stoy(x * .021 + 5, z * .021) > .4 && !inni(x, z)); const i = Math.floor(x / SKOG_RUTE + 50), j = Math.floor(z / SKOG_RUTE + 50); if (i < 0 || j < 0 || i > 99 || j > 99) return true; return SKOGKART[j][i] === '#'; };
  function hoyde(x, z) {
    if (Bane.tema === 'bord') return -.12;
    if (Bane.tema === 'grotte') { const d = avst(x, z), t = Math.min(1, Math.max(0, (d - 23) / 5)); /* stiger først bak isveggen, ellers stikker de grove trekantene ut på isen */ return -.12 + t * (13.5 + 4 * stoy(x * .05, z * .05)); }
    if (Bane.aapen) { const o = Math.max(0, Math.hypot(x, z + 115) - 300); return -.05 + Math.min(1, o / 40) * (1.2 + 2 * stoy(x * .03, z * .03)) + Math.min(1, Math.max(0, o - 60) / 260) ** 1.6 * (26 + 48 * stoy(x * .006 + 3, z * .006)); }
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

  function isTekstur(kant = 1) {
    const c = lerret(512, 1024, (g, w, h) => {
      g.fillStyle = '#a9c0d6'; g.fillRect(0, 0, w, h);
      const im = g.getImageData(0, 0, w, h), d = im.data;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const v = y / h, sl = (a, b, k) => stoy(x * a + k, y * b) * (1 - v) + stoy(x * a + k, (y - h) * b + 0) * v; // sømløs på langs
        const q = sl(.018, .01, 0) * .6 + sl(.06, .03, 50) * .4, k = Math.abs(x / w - .5) * 2, sn = kant * Math.max(0, Math.min(1, (k - .8) * 5 + (q - .5) * 1.5)), i = (y * w + x) * 4, f = (q - .5) * 52 + (hash(x, y) - .5) * 9;
        d[i] = (150 + f) * (1 - sn) + 240 * sn; d[i + 1] = (180 + f) * (1 - sn) + 245 * sn; d[i + 2] = (208 + f * .8) * (1 - sn) + 251 * sn;
      } g.putImageData(im, 0, 0);
      for (let i = 0; i < 620; i++) { const x = w * (kant ? .08 + .84 * rnd() : rnd()), y = rnd() * h, l = 60 + rnd() * 380, b = (rnd() - .5) * 60; g.strokeStyle = rnd() < .62 ? `rgba(255,255,255,${.05 + rnd() * .2})` : `rgba(70,110,150,${.04 + rnd() * .13})`; g.lineWidth = .6 + rnd() * 2.2; for (const o of [0, -h, h]) { g.beginPath(); g.moveTo(x, y + o); g.quadraticCurveTo(x + b, y + l / 2 + o, x + b * .4, y + l + o); g.stroke(); } }
    });
    const t = tekstur(c); t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
  }
  function band(fra, til, n, hf, fullUV) { // bånd langs banen. hf(u, s, side) = høyde
    const pos = [], uv = [], idx = [], M = Bane.N * 2;
    for (let i = 0; i <= M; i++) { const s = (i % M) / M * Bane.LENGDE; for (let j = 0; j <= n; j++) { const u = j / n, d = fra + (til - fra) * u, p = Bane.punkt(s, d); pos.push(p.x, hf(u, s, d), p.z); uv.push(fullUV ? u : d / 6, i / M * Math.round(Bane.LENGDE / 26)); } }
    const o = til > fra; for (let i = 0; i < M; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; if (o) idx.push(a, b, a + 1, b, b + 1, a + 1); else idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  function granGeo(lag, type = 1) {
    const pos = [], col = [], norm = [], idx = [], G = new THREE.Color(0x2a5145), M = new THREE.Color(0x193931), W = new THREE.Color(0xeaf1fa);
    const jul = lag === 10, fjern = lag < 3, n = jul ? 10 : fjern ? 6 : lag > 4 ? 7 : 5;
    const ant = jul ? 66 : fjern ? 12 : lag > 4 ? lag * 5 + type : lag === 4 ? 21 : 16;
    const kule = new THREE.Sphere(new THREE.Vector3(0, .52, 0), 0);
    const punkt = (a, r, y, sno, opp) => {
      const x = Math.cos(a), z = Math.sin(a), f = Math.sqrt(1 - opp * opp);
      kule.radius = Math.max(kule.radius, Math.hypot(r, y - kule.center.y));
      pos.push(x * r, y, z * r); norm.push(x * f, opp, z * f);
      if (sno) col.push(W.r * sno, W.g * (.25 + .75 * sno), W.b * (.55 + .45 * sno));
      else { const c = fjern || opp < -.1 ? M : G; col.push(c.r, c.g, c.b); }
      return pos.length / 3 - 1;
    };
    // Mørk kjerne og en smal snøtopp
    const bredde = fjern ? .19 : jul ? .138 : .095 + .012 * Math.max(0, 5 - lag);
    for (const sno of [0, 1]) {
      const topp = punkt(0, 0, 1, sno, 1), m = sno ? 5 : n;
      for (let i = 0; i < m; i++) {
        const a = i * 2 * Math.PI / m, v = hash(i + 35 * type, 0);
        const j = sno ? punkt(a, .03, .869 + .036 * hash(6, i), .98, .46) : punkt(a, bredde * (.85 + .25 * v), .085, 0, .2);
        idx.push(topp, topp + 1 + (i + 1) % m, j);
      }
    }
    // Doble hjørner langs snøkanten gir skarpt fargeskille og egne normaler for snø og bar.
    const kant = (a, r, y, sno, opp) => {
      const j = punkt(a, r, y, sno, opp); if (!fjern) punkt(a, r, y, 0, -.16); return j;
    };
    // Hengende greiner i spiral, med to eller tre spisser under snøen
    for (let i = 0; i < ant; i++) {
      const h = k => hash(i + type * 71, k + 3), a = i * 2.4 + .45 * h(1), b = (3.35 + .19 * type + 1.28 * h(5)) / n;
      const y = fjern ? .085 + .72 * Math.max(0, i - 1 + h(0)) / ant : Math.max(jul ? .1 : .085, .075 + .78 * (i - 4.3 + 1.48 * h(0)) / (ant - 3.6)), t = (y - .085) / .915;
      const r = (jul ? .253 : .235) * (1 - t) * (.81 + .025 * type + .273 * h(2)), dy = Math.min(.77 * (1 - y), (fjern ? .395 : .147 + .71 / Math.max(4, lag)) * (1 - .39 * t) * (.89 + .23 * h(3)));
      const rot = punkt(a, .09 * (1 - y - dy), y + dy, .82, .46), rygg = kant(a + .17 * (h(8) - .5), r * (fjern ? 1.075 : .88), y + dy * (.17 + .135 * h(6) - .017 * type), 1, .92);
      const spiss = fjern ? -1 : punkt(a, r, y, 0, .12), langside = h(4) < .5 ? -1 : 1;
      for (const k of [-1, 1]) {
        const side = kant(a + k * b, r * (.555 + .18 * h(k + 16)), y + dy * (.15 + .25 * h(k + 10) - .017 * type), .86, .38);
        const u = k < 0 ? rygg : side, v = k < 0 ? side : rygg;
        idx.push(rot, u, v);
        if (fjern) continue; // Bare snøflekker på den grønne kjernen
        const naal = punkt(a + k * b * .77, r * (.71 + .18 * h(k + 23)), y + dy * (.018 + .086 * h(k + 20)), 0, -.05);
        idx.push(u + 1, naal, v + 1);
        if (lag >= 4 || k === langside) idx.push(u + 1, spiss, v + 1);
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3)); g.setIndex(idx); g.boundingSphere = kule; return g;
  }
  function stjerneTekstur() {
    if (Bane.id === 'jul') return tekstur(lerret(256, 256, Jul.stang)); if (Bane.id === 'verksted') return tekstur(lerret(256, 256, Jul.gave)); const kald = Bane.tema === 'grotte';
    return tekstur(lerret(256, 256, (g, w) => {
      const r = g.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, kald ? 'rgba(150,235,255,.95)' : 'rgba(255,214,120,.95)'); r.addColorStop(.25, kald ? 'rgba(60,170,255,.45)' : 'rgba(249,168,0,.45)'); r.addColorStop(1, kald ? 'rgba(60,170,255,0)' : 'rgba(249,168,0,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w);
      g.translate(128, 128); g.strokeStyle = '#fff'; g.lineCap = 'round'; for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.lineWidth = 7; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -62); g.stroke(); g.lineWidth = 5; g.beginPath(); g.moveTo(-17, -56); g.lineTo(0, -38); g.lineTo(17, -56); g.moveTo(-11, -34); g.lineTo(0, -23); g.lineTo(11, -34); g.stroke(); }
    }));
  }
  const bilde = src => { const t = new THREE.TextureLoader().load(src); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

  function lag(scene, renderer, kval) {
    const jul = Bane.tema === 'jul', grotte = Bane.tema === 'grotte', bord = Bane.tema === 'bord', inne = Bane.inne, A = Bane.aapen, paaFlata = (x, z, m = 4) => A && Math.hypot(x - A.x, z - A.z) < A.r + m; fro = 26028; regnFelt();
    const himmel = lagHimmel(scene);
    const sol = new THREE.DirectionalLight(0xffffff, 3), hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1);
    sol.castShadow = true; sol.shadow.mapSize.setScalar(kval > 1 ? 2048 : 1024); const k = sol.shadow.camera; k.left = k.bottom = -48; k.right = k.top = 48; k.near = 1; k.far = 260; sol.shadow.bias = -.0006; sol.shadow.normalBias = .05; scene.add(sol, sol.target, hemi);
    scene.fog = new THREE.FogExp2(0xffffff, .003);
    // snøgrunn
    const n = kval ? 210 : 130, pl = new THREE.PlaneGeometry(1300, 1300, n, n); pl.rotateX(-Math.PI / 2); const pp = pl.attributes.position; for (let i = 0; i < pp.count; i++) pp.setY(i, hoyde(pp.getX(i), pp.getZ(i))); pl.computeVertexNormals();
    const korn = tekstur(lerret(256, 256, (g, w) => { const im = g.createImageData(w, w); for (let i = 0; i < w * w; i++) { const x = i % w, y = i / w | 0, f = 128 + (hash(x, y) - .5) * 46 + (hash(x >> 2, y >> 2) - .5) * 34; im.data.set([f, f, f, 255], i * 4); } g.putImageData(im, 0, 0); }), false); korn.wrapS = korn.wrapT = THREE.RepeatWrapping; korn.anisotropy = 4;
    const snoGrunn = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .92, bumpMap: korn, bumpScale: 1.6 }), snoKant = snoGrunn.clone(); const glitter = { value: 1 }; for (const m of [snoGrunn, snoKant]) m.onBeforeCompile = s => { s.uniforms.glitter = glitter; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vGl;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGl = position.xz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vGl; uniform float glitter;').replace('#include <opaque_fragment>', `#include <opaque_fragment>\n{ float av = length(vViewPosition); vec2 gp = vGl * 60., c = floor(gp); float h = fract(sin(dot(c, vec2(127.1, 311.7))) * 43758.5453); float bl = pow(max(0., sin(h * 97. + dot(vViewPosition.xy, vec2(2.3, 1.7)) + av * 1.9)), 14.); gl_FragColor.rgb += step(.965, h) * bl * glitter * smoothstep(.5, .15, length(fract(gp) - .5)) * smoothstep(45., 14., av) * smoothstep(4., 9., av) * (.35 + gl_FragColor.g); }`); }; { const t = korn.clone(); t.repeat.set(160, 160); snoGrunn.bumpMap = t; }
    const grunn = new THREE.Mesh(pl, snoGrunn); grunn.receiveShadow = true; scene.add(grunn);
    if (bord) { grunn.visible = false; const t = Bord.tre(), K = Bord.KANT; t.repeat.set(24, 24); const pt = new THREE.Mesh(new THREE.BoxGeometry(2 * K, 16, 2 * K), new THREE.MeshStandardMaterial({ map: t, roughness: .62 })); pt.position.y = -8.12; pt.receiveShadow = true; scene.add(pt); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(30, 314, 30), pt.material); b.position.set(x * (K - 26), -173, z * (K - 26)); scene.add(b); } }
    // is
    const isM = new THREE.MeshStandardMaterial({ map: isTekstur(), roughness: .1, metalness: 0, envMapIntensity: 1.5 }), blank = { value: 1 }, is = new THREE.Mesh(band(-Bane.HALV - .7, Bane.HALV + .7, 4, () => 0, true), isM); is.receiveShadow = true; scene.add(is);
    let flateM = null; if (A) { const t = isTekstur(0); t.wrapS = THREE.RepeatWrapping; t.repeat.set(A.r / 7, A.r / 14); flateM = isM.clone(); flateM.map = t; flateM.polygonOffset = true; flateM.polygonOffsetFactor = -1; flateM.polygonOffsetUnits = -2; const f = new THREE.Mesh(new THREE.CircleGeometry(A.r + .7, 72).rotateX(-Math.PI / 2), flateM); f.position.set(A.x, .008, A.z); f.receiveShadow = true; scene.add(f); }
    // Månen skal ikke gi en lysende flekk på isen; solglansen i skumringen beholdes.
    const dempGlans = s => { s.uniforms.blank = blank; const k = 'reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );', c = THREE.ShaderChunk.lights_physical_pars_fragment; if (c.includes(k)) s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', 'uniform float blank;\n' + c.replace(k, k.replace(';', ' * blank;'))); };
    isM.onBeforeCompile = dempGlans; if (flateM) flateM.onBeforeCompile = dempGlans;
    // snøkanter. I grotta er de vegger av is, og på den åpne plassen finnes de ikke.
    const isvegg = new THREE.MeshStandardMaterial({ color: 0x7cc4e6, roughness: .32, metalness: 0, flatShading: true, emissive: 0x0b4f78, emissiveIntensity: .55, side: THREE.DoubleSide });
    const isveggH = (u, s, d) => { const o = d > 0 ? 3 : 40, f = Math.min(1, u / .8) ** .42; return -.05 + f * (13.5 + 3.5 * stoy(s * .05, o)) + f * f * (2.2 * (stoy(s * .3 + u * 5, u * 6 + o) - .5) + .9 * (stoy(s * .22, u * 9 + o) - .5)); };
    // lysende årer i isen: gir veggene liv uten egne lyskilder
    isvegg.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vVp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvVp = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vVp; float ih(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5);} float inz(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(ih(i),ih(i+vec3(1,0,0)),f.x),mix(ih(i+vec3(0,1,0)),ih(i+vec3(1,1,0)),f.x),f.y),mix(mix(ih(i+vec3(0,0,1)),ih(i+vec3(1,0,1)),f.x),mix(ih(i+vec3(0,1,1)),ih(i+vec3(1,1,1)),f.x),f.y),f.z);}').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float a=inz(vVp*.16), b2=inz(vVp*.55+7.); float aare=smoothstep(.1,.0,abs(a-.5))*smoothstep(.35,.7,b2); totalEmissiveRadiance = totalEmissiveRadiance*(.35+1.3*a) + vec3(.1,.75,1.)*aare*1.15 + vec3(.5,.2,.9)*smoothstep(.8,.95,inz(vVp*.07+3.))*.5; }'); };
    const prof = (u, s, d) => { const h = .75 + .85 * stoy(s * .16, d > 0 ? 3 : 40) + .3 * stoy(s * .7, d > 0 ? 8 : 60), f = u < .32 ? Math.sin(u / .32 * Math.PI / 2) : 1 - (u - .32) / .68; return -.05 + h * Math.max(0, f) ** (u < .32 ? 1 : 1.3) + .16 * (stoy(s * 1.4 + u * 9, u * 7 + (d > 0 ? 0 : 30)) - .5) * (u > .05 && u < .9 ? 1 : 0) - (u > .96 ? .35 : 0); };
    if (!A) for (const s of [1, -1]) { if (grotte) scene.add(new THREE.Mesh(band(s * (Bane.HALV + 5.6), s * (Bane.HALV + 13.5), 7, isveggH), isvegg)); /* isveggen står bak snøkanten, så det er plass til kameraet */ const m = new THREE.Mesh(band(s * (Bane.HALV - .1), s * (Bane.HALV + 6), 9, prof), snoKant); m.receiveShadow = true; m.castShadow = kval > 1; scene.add(m); }

    if (grotte) { // tak, istapper og lysende krystaller
      const tak = new THREE.PlaneGeometry(640, 640, 80, 80); tak.rotateX(Math.PI / 2); const tp = tak.attributes.position;
      for (let i = 0; i < tp.count; i++) { const x = tp.getX(i), z = tp.getZ(i), d = avst(x, z); tp.setY(i, 10.5 + 10 * Math.max(0, 1 - d / 31) ** .7 + 3.2 * stoy(x * .06 + 7, z * .06) + 1.5 * stoy(x * .21, z * .21 + 4)); }
      tak.computeVertexNormals(); scene.add(new THREE.Mesh(tak, isvegg));
      const mx = new THREE.Matrix4(), qt = new THREE.Quaternion(), ey = new THREE.Euler(), sk = new THREE.Vector3(), po = new THREE.Vector3(), C = new THREE.Color();
      const tapper = []; for (let i = 0; i < 2600 && tapper.length < (kval ? 420 : 240); i++) { const x = (rnd() - .5) * 560, z = (rnd() - .5) * 560, d = avst(x, z); if (d > 23) continue; const l = d < 13 ? 1 + rnd() * 2.2 : 1.5 + rnd() * 5; tapper.push([x, 10.5 + 10 * Math.max(0, 1 - d / 31) ** .7 + 3.2 * stoy(x * .06 + 7, z * .06) + 1.5 * stoy(x * .21, z * .21 + 4) + .4, z, l]); }
      const tm = new THREE.InstancedMesh(new THREE.ConeGeometry(.5, 1, 5).translate(0, .5, 0).rotateX(Math.PI), isvegg, tapper.length); tapper.forEach(([x, y, z, l], i) => tm.setMatrixAt(i, mx.compose(po.set(x, y, z), qt.setFromEuler(ey.set((rnd() - .5) * .2, rnd() * 6, (rnd() - .5) * .2)), sk.set(.25 + l * .13, l, .25 + l * .13)))); tm.frustumCulled = false; scene.add(tm);
      const FK = [[.25, 1.7, 2.6], [.5, 2.3, 1.6], [1.9, .6, 2.4], [.3, 1.2, 2.8], [2.3, 1.7, .5]], kr = [];
      for (let s = 6, n = 0; s < Bane.LENGDE; s += 9 + rnd() * 9, n++) { const side = n % 2 ? 1 : -1, f = FK[(n / 3 | 0) % FK.length], q = 3 + rnd() * 3 | 0; for (let j = 0; j < q; j++) { const p = Bane.punkt(s + (rnd() - .5) * 4, side * (Bane.HALV + 5.4 + rnd() * 2.4)), h = .9 + rnd() * 2.6; kr.push([p.x, isveggH(.1, s, side) * .35 + h * .3, p.z, h, f]); } }
      const km = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: true }), kr.length); kr.forEach(([x, y, z, h, f], i) => { km.setMatrixAt(i, mx.compose(po.set(x, y, z), qt.setFromEuler(ey.set((rnd() - .5) * 1.1, rnd() * 6, (rnd() - .5) * 1.1)), sk.set(h * .22, h, h * .22))); km.setColorAt(i, C.setRGB(f[0], f[1], f[2]).multiplyScalar(.55 + rnd() * .5)); }); km.frustumCulled = false; scene.add(km);
    }

    // skog, delt i ruter så bare det man ser blir tegnet
    const gran = [], kule = new THREE.Sphere(), farge = new THREE.Color(), tm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, shadowSide: THREE.FrontSide }), ruter = new Map(), tetthet = [6.6, 5.4, 4.7][kval];
    const plant = (x, z, h) => { const key = Math.floor(x / 90) + ',' + Math.floor(z / 90); if (!ruter.has(key)) ruter.set(key, []); ruter.get(key).push([x, z, h]); };
    for (let z = -520; z < 520; z += tetthet) for (let x = -520; x < 520; x += tetthet) { const u = x + (rnd() - .5) * tetthet * 1.3, v = z + (rnd() - .5) * tetthet * 1.3, r = Math.hypot(u, v), d = avst(u, v); if (r > 520 || d < 17 || !skog(u, v)) continue; if (d > 95 && rnd() < .45) continue; if (r > 400 && rnd() < .3) continue; plant(u, v, 7 + rnd() * 9 + (rnd() < .12 ? 5 : 0)); }
    // små klynger inne på sletta: gir fartsfølelse
    for (let i = 0; i < (inne || A ? 0 : 150); i++) { const x = (rnd() - .5) * 640, z = (rnd() - .5) * 560, d = avst(x, z); if (skog(x, z) || d < 21 || (jul && Math.hypot(x, z - 30) < 48) || (Bane.id === 'verksted' && Math.hypot(x + 36, z + 34) < 46) || Math.hypot(x - Bane.P[0].x, z - Bane.P[0].z) < 60) continue; const q = 2 + rnd() * 5 | 0; for (let j = 0; j < q; j++) { const u = x + (rnd() - .5) * 13, v = z + (rnd() - .5) * 13; if (avst(u, v) > 17.5) plant(u, v, 3.5 + rnd() * 8); } }
    const mx = new THREE.Matrix4(), qt = new THREE.Quaternion(), ey = new THREE.Euler(), sk = new THREE.Vector3(), po = new THREE.Vector3(); let antall = 0;
    for (const [key, l] of ruter) {
      const [cx, cz] = key.split(',').map(v => (+v + .5) * 90), skygge = avst(cx, cz) <= (jul ? 42 : 85);
      // Nærmeste tre styrer detaljene, én fasong og ett tegnekall per rute og pass.
      let d = Infinity; for (const [x, z] of l) d = Math.min(d, avst(x, z));
      const lag = d > (kval ? 160 : 115) ? 2 : d > 33 ? 3 : skygge ? 5 + kval : 4, type = Math.floor(hash(cx, cz) * 3);
      const m = new THREE.InstancedMesh(gran[3 * lag + type] ||= granGeo(lag, type), tm, l.length); antall += l.length;
      l.forEach(([x, z, h], i) => {
        const b = h * (.74 + .32 * hash(x, z)), t = hash(z, x), lys = .88 + .18 * hash(x + 11, z);
        ey.set((rnd() - .5) * .05, rnd() * 6.3, (rnd() - .5) * .05);
        m.setMatrixAt(i, mx.compose(po.set(x, hoyde(x, z) - h * .09, z), qt.setFromEuler(ey), sk.set(b * (.9 + rnd() * .3), h, b * (.9 + rnd() * .3))));
        m.setColorAt(i, farge.setRGB(.955 + .035 * t, 1 - .01 * t, 1).multiplyScalar(lys));
      });
      // Stram inn rutekula én gang. Bare trær som kan øke radiusen må måles.
      m.computeBoundingSphere();
      const p = m.geometry.attributes.position, s = m.boundingSphere; let r2 = 0;
      for (let i = 0; i < m.count; i++) {
        m.getMatrixAt(i, mx); kule.copy(m.geometry.boundingSphere).applyMatrix4(mx);
        if (kule.center.distanceTo(s.center) + kule.radius <= Math.sqrt(r2)) continue;
        for (let j = 0; j < p.count; j++) r2 = Math.max(r2, po.fromBufferAttribute(p, j).applyMatrix4(mx).distanceToSquared(s.center));
      }
      s.radius = Math.sqrt(r2); m.castShadow = skygge; scene.add(m);
    }

    // brøytestikker
    const st = []; for (let s = 0; s < (inne ? 0 : Bane.LENGDE); s += 15) for (const d of [1, -1]) { const p = Bane.punkt(s + (d > 0 ? 0 : 7.5), d * (Bane.HALV + (grotte ? -.2 : 2.1))); if (!paaFlata(p.x, p.z)) st.push(p); }
    const stikk = new THREE.InstancedMesh(new THREE.CylinderGeometry(.03, .035, 1.7, 5), new THREE.MeshStandardMaterial({ color: 0x844c82, roughness: .6 }), st.length), ref = new THREE.InstancedMesh(new THREE.CylinderGeometry(.04, .04, .2, 5), new THREE.MeshStandardMaterial({ color: 0xf9a800, emissive: 0xf9a800, emissiveIntensity: .35 }), st.length);
    st.forEach((p, i) => { ey.set((rnd() - .5) * .16, 0, (rnd() - .5) * .16); qt.setFromEuler(ey); stikk.setMatrixAt(i, mx.compose(po.set(p.x, 1.5, p.z), qt, sk.set(1, 1, 1))); ref.setMatrixAt(i, mx.compose(po.set(p.x, 2.2, p.z), qt, sk)); }); stikk.frustumCulled = ref.frustumCulled = false; stikk.castShadow = kval > 1; scene.add(stikk, ref);

    // pilskilt i yttersving
    const pil = snu => tekstur(lerret(512, 160, (g, w, h) => { g.fillStyle = '#844C82'; g.fillRect(0, 0, w, h); g.strokeStyle = '#F5F6F3'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16); g.lineWidth = 26; g.lineJoin = 'miter'; for (let i = 0; i < 4; i++) { const x = 100 + i * 100, k = snu ? 26 : -26; g.beginPath(); g.moveTo(x + k, 36); g.lineTo(x - k, 80); g.lineTo(x + k, 124); g.stroke(); } }));
    const pilV = new THREE.MeshStandardMaterial({ map: pil(true), roughness: .6 }), pilH = new THREE.MeshStandardMaterial({ map: pil(false), roughness: .6 }), hvit = new THREE.MeshStandardMaterial({ color: 0xf5f6f3, roughness: .6 }), tre = new THREE.MeshStandardMaterial({ color: 0x6b4a35, roughness: .9 });
    const tavle = (w, h, front, bunn = 1.0) => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .08), [hvit, hvit, hvit, hvit, front, hvit]); m.position.y = bunn + h / 2; m.castShadow = true; g.add(m); for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.1, bunn + h, .1), tre); p.position.set(s * w * .4, (bunn + h) / 2, -.08); g.add(p); } return g; };
    const svinger = []; Bane.LYSGLIMT.forEach((l, i) => { if (i % 3 === 1) svinger.push(l); });
    if (!inne) svinger.forEach(l => { for (const o of [-6, 9]) { if (paaFlata(l.x, l.z, 14)) continue; const v = Bane.punkt(l.s).k > 0, p = Bane.punkt(l.s + o, (v ? -1 : 1) * (Bane.HALV + 4.2)), t = tavle(3.4, 1.05, v ? pilV : pilH, 1.1); t.position.set(p.x, 0, p.z); const c = Bane.punkt(l.s + o - 16); t.lookAt(c.x, 0, c.z); scene.add(t); } });

    // reklameskilt for prosjektet selv
    const skilt = (img, bg, w, h, f) => { const c = lerret(1024, Math.round(1024 * h / w), g => { g.fillStyle = bg; g.fillRect(0, 0, 1024, 1024); }), t = tekstur(c), i = new Image(); i.onload = () => { const g = c.getContext('2d'), b = Math.min(1024 * f / i.width, c.height * .8 / i.height); g.drawImage(i, 512 - i.width * b / 2, c.height / 2 - i.height * b / 2, i.width * b, i.height * b); t.needsUpdate = true; }; i.src = img; t.anisotropy = 4; return new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: .32, roughness: .55 }); };
    const mL = skilt(GRAFIKK.logo, '#844C82', 7, 2, .8), mG = skilt(GRAFIKK.lysglimt, '#3B83BD', 7, 2, .8);
    for (const [s, d, m] of [[95, 1, mL], [180, -1, mG], [470, 1, mG], [900, -1, mL], [1290, 1, mG], [1700, -1, mL], [2120, 1, mL], [2480, -1, mG]]) { if (s > Bane.LENGDE - 60 || inne) continue; const p = Bane.punkt(s, d * (Bane.HALV + 5.2)); if (paaFlata(p.x, p.z, 8)) continue; const t = tavle(7, 2, m, .9), c = Bane.punkt(s - 34, 0); t.position.set(p.x, 0, p.z); t.lookAt(c.x, 0, c.z); scene.add(t); }

    // startportal
    const portal = new THREE.Group(), P0 = Bane.punkt(12), blaa = new THREE.MeshStandardMaterial({ color: 0x3b83bd, roughness: .5 }), lil = new THREE.MeshStandardMaterial({ color: 0x844c82, emissive: 0x844c82, emissiveIntensity: .28, roughness: .5 }), B = Bane.HALV + 1.6;
    for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.1, 6.4, 1.1), lil); b.position.set(s * B, 3.2, 0); b.castShadow = true; portal.add(b); const f = new THREE.Mesh(new THREE.BoxGeometry(1.5, .5, 1.5), blaa); f.position.set(s * B, .25, 0); portal.add(f); }
    const mP = skilt(GRAFIKK.elsa, '#844C82', 2 * B + 1.1, 2.3, .34), bj = new THREE.Mesh(new THREE.BoxGeometry(2 * B + 1.1, 2.3, .9), [lil, lil, hvit, lil, mP, mP]); bj.position.y = 6.3; bj.castShadow = true; portal.add(bj);
    const lampe = [0, 1, 2].map(i => { const m = new THREE.Mesh(new THREE.SphereGeometry(.24, 14, 10), new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0x000000 })); m.position.set((1 - i) * .8, 4.85, -.3); portal.add(m); return m.material; });
    portal.position.set(P0.x, 0, P0.z); portal.rotation.y = Math.atan2(P0.tx, P0.tz) + Math.PI; if (!A) scene.add(portal);
    const ruteT = tekstur(lerret(256, 32, g => { for (let i = 0; i < 32; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#F5F6F3' : '#844C82'; g.fillRect(i * 8, j * 8, 8, 8); } })), linje = new THREE.Mesh(new THREE.PlaneGeometry(2 * Bane.HALV, 2.1), new THREE.MeshStandardMaterial({ map: ruteT, transparent: true, opacity: .8, roughness: .4, polygonOffset: true, polygonOffsetFactor: -2 })); linje.rotation.set(-Math.PI / 2, 0, 0); { const h = new THREE.Group(); h.add(linje); h.position.set(P0.x, .012, P0.z); h.rotation.y = Math.atan2(P0.tx, P0.tz); linje.receiveShadow = true; if (!A) scene.add(h); }

    // depot: varmestue, bålpanne og folk
    const side = avst(Bane.punkt(20, 40).x, Bane.punkt(20, 40).z) > avst(Bane.punkt(20, -40).x, Bane.punkt(20, -40).z) ? 1 : -1, D = Bane.punkt(30, side * (Bane.HALV + 15)), dep = new THREE.Group(); dep.position.set(D.x, 0, D.z); dep.lookAt(Bane.punkt(26).x, 0, Bane.punkt(26).z); if (A) { dep.position.set(A.x + 62, 0, A.z + 78); dep.lookAt(A.x, 0, A.z); } dep.visible = !inne;
    const flate = new THREE.Mesh(new THREE.CylinderGeometry(15, 19, .5, 28), snoKant); flate.position.y = -.05; flate.receiveShadow = true; dep.add(flate);
    const vegg = new THREE.MeshStandardMaterial({ color: 0x8c2f2b, roughness: .85 }), taks = new THREE.MeshStandardMaterial({ color: 0xf4f7fb, roughness: .9 }), vindu = new THREE.MeshStandardMaterial({ color: 0xffd58a, emissive: 0xffb648, emissiveIntensity: 1.1 });
    const bx = (w, h, d, x, y, z, m, p = dep) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; p.add(b); return b; };
    bx(7, 2.7, 4.4, -3, 1.55, -5, vegg); for (const s of [-1, 1]) { const t = bx(7.8, .34, 3.1, -3, 3.55, -5 + s * 1.28, taks); t.rotation.x = s * .55; } bx(1, 2, .1, -1, 1.2, -2.77, hvit); for (const x of [-5.4, -3.6]) { bx(1.2, 1, .1, x, 1.75, -2.78, hvit); bx(1, .8, .12, x, 1.75, -2.76, vindu); }
    { const gv = new THREE.Shape([new THREE.Vector2(-2.2, 0), new THREE.Vector2(2.2, 0), new THREE.Vector2(0, 1.4)]), ge = new THREE.ExtrudeGeometry(gv, { depth: 6.9, bevelEnabled: false }), m = new THREE.Mesh(ge, vegg); m.rotation.y = Math.PI / 2; m.position.set(-6.45, 2.9, -5); dep.add(m); }
    const baal = new THREE.Mesh(new THREE.ConeGeometry(.35, 1, 7), new THREE.MeshBasicMaterial({ color: 0xffa02e })); baal.position.set(3.5, .95, 1); dep.add(baal); const pan = new THREE.Mesh(new THREE.CylinderGeometry(.6, .35, .35, 12), new THREE.MeshStandardMaterial({ color: 0x1b1b1e })); pan.position.set(3.5, .5, 1); dep.add(pan);
    const glo = new THREE.PointLight(0xff9a3c, 14, 22, 1.6); glo.position.set(3.5, 1.7, 1); dep.add(glo);
    const jakker = [0x99548f, 0x398ed0, 0xffb52c, 0xe45239, 0x208477, 0xffedcf, 0x385587, 0xd14b72], folk = [], ant = kval ? 16 : 9;
    const stoff = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .88 });
    // To fargemasker: jakke og ermer følger instanceColor, lue, skjerf og votter får egen garnfarge.
    stoff.onBeforeCompile = s => { s.vertexShader = 'attribute vec2 plagg; attribute vec3 garn;\n' + s.vertexShader.replace('#include <color_vertex>', 'vColor = color + plagg.x * instanceColor + plagg.y * garn;'); };
    function figur(arm) {
      const pos = [], col = [], maske = [], idx = [], c = new THREE.Color(), jakke = -1, ull = -2, krem = 0xfff3db, mork = 0x321f29;
      const punkt = (f, x, y, z) => { pos.push(x, y, z); c.set(f < 0 ? 0 : f); col.push(c.r, c.g, c.b); maske.push(+(f === jakke), +(f === ull)); };
      // Ringer nedenfra og opp: høyde, bredde- og dybderadius, forskyvning i x og z. Null radius gir en spiss.
      const form = (f, n, x, z, ...ringer) => {
        let a = 0, m = 0;
        for (const [y, r, d = r, dx = 0, dz = 0] of ringer) {
          const b = pos.length / 3, k = r ? n : 1;
          for (let i = 0; i < k; i++) { const v = i * 2 * Math.PI / n; punkt(f, x + dx + r * Math.sin(v), y, z + dz + d * Math.cos(v)); }
          if (m) for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (m > 1) idx.push(a + i, a + j, b + i % k); if (k > 1) idx.push(b + i, a + j % m, b + j); }
          a = b; m = k;
        }
      };
      const merke = (f, x, y, z, r, h, dx = 0, dy = 0) => {
        const b = pos.length / 3;
        for (let i = 0; i < 8; i++) { const u = r * Math.cos(i * Math.PI / 4), v = h * Math.sin(i * Math.PI / 4); punkt(f, x + u, y + v, z + u * dx + v * dy); }
        for (let i = 1; i < 7; i++) idx.push(b, b + i, b + i + 1);
      };
      const dusk = (x, y) => form(krem, 6, x, 0, [y - .09, 0], [y - .036, .088], [y + .04, .085], [y + .09, 0]);
      if (arm) {
        form(jakke, 6, 0, 0, [-.105, 0], [.008, .114], [.37, .094, .094, 0, .045]);
        form(krem, 6, 0, .045, [.37, .094], [.423, .085, .085, 0, .01]);
        form(ull, 6, 0, .055, [.423, .085], [.531, .092, .088, 0, .024], [.579, 0, 0, 0, .035]);
        form(ull, 4, 0, .148, [.413, 0], [.474, .045], [.503, 0]);
      } else {
        for (const s of [-1, 1]) {
          const x = s * .141;
          form(0x30384f, 6, x, 0, [.2, .102], [.66, .12]);
          form(0x422f36, 6, x, .046, [0, 0], [0, .124, .188], [.108, .124, .18], [.202, .124, .124, 0, -.046]);
          form(0xc28658, 6, x, 0, [.202, .124], [.258, .104]);
        }
        form(jakke, 8, 0, 0, [.545, 0], [.56, .294, .213], [.68, .316, .23], [1.18, .286, .216], [1.3, .247, .19], [1.365, 0]);
        for (const y of [.78, .96, 1.14]) merke(krem, 0, y, .255 - .027 * y, .024, .024);
        form(ull, 8, 0, 0, [1.249, .249, .19], [1.36, .274, .239], [1.44, .087]);
        form(ull, 4, .128, .207, [.98, 0], [.988, .084, .046], [1.354, .081, .046, -.052]);
        form(krem, 4, .117, .207, [1.04, .086, .05], [1.084, .086, .05, -.006]);
        // Runde kinn, øyne og smil mot banen (+z).
        form(0xffbe94, 10, 0, .024, [1.39, 0], [1.465, .19, .18], [1.55, .224, .203], [1.72, .217, .2]);
        for (const s of [-1, 1]) {
          merke(mork, s * .078, 1.598, .209, .022, .032, -s * .3);
          merke(0xf27663, s * .114, 1.536, .196, .035, .019, -s * .3, .24);
        }
        const b = pos.length / 3;
        for (let i = -2; i <= 2; i++) { const y = 1.49 + .009 * i * i, z = .218 - .006 * Math.abs(i); punkt(mork, i * .028, y, z); punkt(mork, i * .028, y + .019, z + .005); }
        for (let i = b; i < b + 8; i += 2) idx.push(i, i + 2, i + 1, i + 1, i + 2, i + 3);
        form(krem, 8, 0, 0, [1.65, .169], [1.677, .26], [1.775, .24]);
        if (jul) { form(ull, 8, 0, 0, [1.775, .24], [1.967, .134, .134, .044], [2.078, .079, .079, .145], [2.02, 0, 0, .285]); dusk(.273, 2.012); }
        else { form(ull, 8, 0, 0, [1.775, .24], [1.874, .197], [1.964, 0]); dusk(0, 1.98); }
      }
      const g = new THREE.BufferGeometry(), n = arm ? ant * 2 : ant;
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('plagg', new THREE.Float32BufferAttribute(maske, 2));
      g.setAttribute('garn', new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3)); g.setIndex(idx); g.computeVertexNormals();
      const m = new THREE.InstancedMesh(g, stoff, n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.castShadow = true; dep.add(m); return m;
    }
    const kropper = figur(false), armer = figur(true), armMx = new THREE.Matrix4(), ramme = new THREE.Box3();
    for (let i = 0; i < ant; i++) {
      const x = -9 + i * 1.25 + rnd() * .5, z = 5.2 + rnd() * 2.6 - (i % 3) * .5, st = .78 + rnd() * .28, t = rnd() * 6, barn = i % 5 === 2;
      const h = barn ? st * .72 : st, b = st * (.94 + .15 * hash(i, 1)) * (barn ? .86 : 1);
      folk.push({ x, z, h, b, t, v: -.035 * x + .28 * (hash(i, 2) - .5), fart: .84 + .34 * hash(i, 3), hopp: (barn ? .24 : .11) + .08 * hash(i, 4) });
      const j = new THREE.Color(jakker[i % 8]).multiplyScalar(.85 + .3 * hash(i, 5)), l = new THREE.Color(jul ? [0xc82131, 0xef3930, 0xaf1634, 0xdb2029][i % 4] : jakker[(i + (i < 8 ? 3 : 5)) % 8]);
      l.multiplyScalar(.88 + .23 * hash(i, 6));
      kropper.setColorAt(i, j); l.toArray(kropper.geometry.attributes.garn.array, i * 3);
      for (let a = 2 * i; a <= 2 * i + 1; a++) { armer.setColorAt(a, j); l.toArray(armer.geometry.attributes.garn.array, a * 3); }
      ramme.expandByPoint(po.set(x, 1.5, z));
    }
    // Fast plass til hele hoppet og utstrakte armer, også før første oppdatering.
    ramme.expandByVector(po.set(.48, 1.45, .48)).getBoundingSphere(kropper.boundingSphere = new THREE.Sphere());
    armer.boundingSphere = kropper.boundingSphere.clone(); armer.boundingSphere.radius += .65;
    function hei(t, jubel) {
      for (let i = 0; i < folk.length; i++) {
        const q = folk[i], u = t * q.fart, svai = Math.sin(u * (jubel ? 4 : 1.65) + q.t) * (jubel ? .06 : .025);
        const y = .196 + (jubel ? q.hopp * Math.max(0, Math.sin(u * 7 + q.t)) : 0);
        kropper.setMatrixAt(i, mx.compose(po.set(q.x, y, q.z), qt.setFromEuler(ey.set(0, q.v, svai)), sk.set(q.b, q.h, q.b)));
        for (let s = -1; s <= 1; s += 2) {
          const v = jubel ? .78 + .46 * Math.sin(u * 9 + q.t + s) : 2.77 + .07 * Math.sin(u * 2 + q.t + s);
          po.set(s * .246, 1.22, 0).applyMatrix4(mx);
          armer.setMatrixAt(i * 2 + (s + 1) / 2, armMx.compose(po, qt.setFromEuler(ey.set(0, q.v, svai - s * v)), sk.set(q.b, q.h, q.b)));
        }
      }
      kropper.instanceMatrix.needsUpdate = armer.instanceMatrix.needsUpdate = true;
    }
    hei(0, false);
    scene.add(dep);

    // et ekorn som følger med fra et pilskilt
    { const e = new THREE.Group(), br = new THREE.MeshStandardMaterial({ color: 0x9c4a22, roughness: .9 }), ly = new THREE.MeshStandardMaterial({ color: 0xf3e2cf, roughness: .9 }), sv = new THREE.MeshBasicMaterial({ color: 0x0b0b0b }), k = (r, x, y, z, m, a = 1, b = 1, c = 1) => { const q = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 9), m); q.position.set(x, y, z); q.scale.set(a, b, c); q.castShadow = true; e.add(q); }; k(.16, 0, .17, 0, br, 1, 1.25, 1); k(.12, 0, .16, .06, ly, .8, 1.1, 1); k(.115, 0, .42, .06, br); k(.05, 0, .39, .16, ly); k(.018, 0, .4, .205, sv); for (const s of [-1, 1]) { k(.022, s * .06, .45, .14, sv); k(.035, s * .07, .54, .03, br, .7, 1.7, .6); k(.035, s * .07, .22, .15, br, 1, 1, 1.6); } k(.12, 0, .2, -.2, br, .8, 1.4, .8); k(.13, 0, .42, -.24, br, .8, 1.3, .9); k(.09, 0, .58, -.18, br); const l = svinger[2], v = Bane.punkt(l.s).k > 0, p = Bane.punkt(l.s + 9, (v ? -1 : 1) * (Bane.HALV + 4.2)); e.position.set(p.x, 2.15, p.z); const c = Bane.punkt(l.s - 8); e.lookAt(c.x, 2.15, c.z); e.scale.setScalar(1.25); scene.add(e); }

    // fjern skogkant
    for (const [r, h, f, o] of [[640, 90, .5, 0], [900, 150, .75, 7]]) { const c = lerret(2048, 256, (g, w, H) => { for (let x = 0; x < w; x += 3) { const b = H * (.46 - .25 * stoy(x / w * 14, o) * (x < w - 120 ? 1 : (w - x) / 120) - .1 * stoy(x / w * 60, o + 4)), t = 9 + rnd() * 16; g.fillStyle = `rgb(${f * 90 + rnd() * 22 | 0},${f * 104 + rnd() * 22 | 0},${f * 130 + rnd() * 22 | 0})`; g.beginPath(); g.moveTo(x - 6, b + t + 6); g.lineTo(x, b - t * .5); g.lineTo(x + 6, b + t + 6); g.fill(); g.fillRect(x - 3, b + t, 7, H); } }), t = tekstur(c); t.wrapS = THREE.RepeatWrapping; t.repeat.x = 3; const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 64, 1, true), new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.BackSide, depthWrite: false })); m.position.y = h * .3; m.renderOrder = -4 + (r < 700 ? .5 : 0); scene.add(m); (scene.userData.fjell ||= []).push(m); }

    // Lysglimt
    const sT = stjerneTekstur(), lys = Bane.LYSGLIMT.map((l, i) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: sT, transparent: true, depthWrite: false, fog: false })); m.position.set(l.x, 1.15, l.z); m.scale.setScalar(2.3); scene.add(m); return { ...l, m, tatt: false, i }; });

    const pynt = bord ? Bord.lag({ scene, kval, avst, rnd }) : jul ? Jul.pynt({ scene, kval, hoyde, rnd, granGeo, svinger }) : null; if (inne) scene.userData.fjell.forEach(m => m.visible = false);

    const snomann = Snomann.lag(scene); snomann.nullstill();
    // kjegler på Isplassen: en ring å ta donuts rundt og en slalåm. De kan kjøres ned, og reiser seg igjen.
    const kjegler = []; if (A && typeof Ekstra !== 'undefined') {
      const ny = (x, z) => { const m = Ekstra.kjegle(); m.position.set(x, 0, z); m.castShadow = true; scene.add(m); kjegler.push({ m, x, z, v: null, t: 0 }); };
      for (let i = 0; i < 8; i++) ny(A.x - 30 + Math.cos(i * .785) * 7, A.z - 28 + Math.sin(i * .785) * 7);
      for (let i = 0; i < 7; i++) ny(A.x - 48 + i * 16, A.z + 38 + (i % 2 ? 2.5 : -2.5));
      ny(A.x + 36, A.z - 30);
    }
    const kjegleSteg = (dt, f) => { for (const k of kjegler) {
      const d2 = (k.m.position.x - f.x) ** 2 + (k.m.position.z - f.z) ** 2;
      if (!k.v) { if (d2 < 2.6 && f.fart > 1.5) { k.v = { x: f.vx * .8 + (rnd() - .5) * 3, y: 3 + f.fart * .22, z: f.vz * .8 + (rnd() - .5) * 3, r: (rnd() - .5) * 14 }; k.t = 0; } continue; }
      k.t += dt; const p = k.m.position; k.v.y -= 14 * dt; p.x += k.v.x * dt; p.y += k.v.y * dt; p.z += k.v.z * dt; k.m.rotation.x += k.v.r * dt; k.m.rotation.z += k.v.r * .7 * dt;
      if (p.y < .22) { p.y = .22; if (k.v.y < -1.5) k.v.y *= -.4; else { k.v.y = 0; k.v.r *= .9; } const br = 1 - Math.min(1, dt * 1.6); k.v.x *= br; k.v.z *= br; }
      if (k.t > 8 && (k.x - f.x) ** 2 + (k.z - f.z) ** 2 > 900) { k.v = null; p.set(k.x, 0, k.z); k.m.rotation.set(0, 0, 0); }
    } };

    const pm = new THREE.PMREMGenerator(renderer); let miljo = null; // hele målet må frigjøres, ikke bare teksturen
    function settLys(navn) {
      if (grotte) navn = 'natt'; if (bord) navn = 'skumring'; const L = LYS[inne ? Bane.tema : navn], el = L.hoyde; sol.color.set(L.sol); sol.intensity = L.solS; hemi.color.set(L.him); hemi.groundColor.set(L.bak); hemi.intensity = L.himS;
      const d = SOL.clone().multiplyScalar(Math.cos(el)); d.y = Math.sin(el); sol.userData.dir = d;
      const u = himmel.u; u.topp.value.set(L.topp); u.midt.value.set(L.midt); u.horis.value.set(L.horis); u.sol.value.copy(d); u.solF.value.set(L.sol); u.stj.value = L.stjerner; u.nord.value = L.nord;
      scene.fog.color.set(L.take); scene.fog.density = L.tett; for (const m of [snoGrunn, snoKant]) m.color.set(L.sno); isM.color.set(navn === 'natt' ? 0x8da2cd : 0xd9e3f2); isM.envMapIntensity = navn === 'natt' ? 3.8 : 2; glitter.value = navn === 'natt' ? .9 : .8; blank.value = navn === 'natt' ? .03 : .1; /* mørkere, blankere is enn snø, så banekanten synes */ glo.intensity = navn === 'natt' ? 45 : 14; ref.material.emissiveIntensity = navn === 'natt' ? 1.1 : .35;
      scene.userData.fjell.forEach((m, i) => m.material.color.set(navn === 'natt' ? (i ? 0x3a4f7a : 0x22304f) : (i ? 0xffffff : 0xdfe3f0)));
      const s2 = new THREE.Scene(), h2 = himmel.m.clone(); s2.add(h2); const b = new THREE.Mesh(new THREE.CircleGeometry(1400, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(L.take).multiplyScalar(.8) })); b.rotation.x = -Math.PI / 2; b.position.y = -20; s2.add(b);
      miljo?.dispose(); miljo = pm.fromScene(s2, .02, 1, 3000); scene.environment = miljo.texture; scene.environmentIntensity = navn === 'natt' ? .8 : .55; api.lys = navn; pynt?.natt?.(navn === 'natt');
    }
    const api = {
      sol, himmel, lampe, lysglimt: lys, snomann, stjerne: sT, antall, hoyde, avst, settLys, folk, lys: '',
      oppdater(t, dt, fokus, kam, jubel, hoy) {
        pynt?.oppdater(t, dt, hoy); snomann.oppdater(t, dt); if (kjegler.length && dt) kjegleSteg(dt, fokus);
        himmel.m.position.copy(kam.position); himmel.u.tid.value = t; scene.userData.fjell.forEach(m => { m.position.x = kam.position.x * .6; m.position.z = kam.position.z * .6; });
        const d = sol.userData.dir, st = 96 / sol.shadow.mapSize.x; const fx = Math.round(fokus.x / st) * st, fz = Math.round(fokus.z / st) * st; sol.target.position.set(fx, 0, fz); sol.position.set(fx + d.x * 120, d.y * 120, fz + d.z * 120);
        lys.forEach((l, i) => { if (l.tatt) { if (l.m.visible) { l.m.scale.addScalar(dt * 14); l.m.material.opacity -= dt * 3.2; if (l.m.material.opacity <= 0) l.m.visible = false; } } else { l.m.position.y = 1.15 + Math.sin(t * 2.2 + i) * .13; l.m.material.rotation = Math.sin(t * .9 + i) * .3; } });
        hei(t, jubel); baal.scale.set(1 + Math.sin(t * 17) * .12, 1 + Math.sin(t * 13 + 1) * .2, 1);
      },
      // frigjør skjermminnet når man bytter bane. Bilen og effektene er flyttet ut først.
      fjern() { const sett = new Set(); scene.traverse(o => { if (o.geometry) sett.add(o.geometry); for (const m of [].concat(o.material || [])) { sett.add(m); for (const k in m) if (m[k]?.isTexture) sett.add(m[k]); } if (o.isInstancedMesh) o.dispose(); }); sett.forEach(q => q.dispose()); miljo?.dispose(); sol.shadow.map?.dispose(); pm.dispose(); },
      nullstill() { for (const k of kjegler) { k.v = null; k.m.position.set(k.x, 0, k.z); k.m.rotation.set(0, 0, 0); } snomann.nullstill(); lys.forEach(l => { l.tatt = false; l.m.visible = true; l.m.material.opacity = 1; l.m.scale.setScalar(2.3); }); }
    };
    return api;
  }
  return { lag };
})();
