// Snøsprut, sladdemerker og snøvær. Faste buffere, ingen nye objekter mens man kjører.
const Effekter = (() => {
  function lag(kval, stjerne) {
    const scene = new THREE.Group();
    // --- partikler ---
    const N = [700, 1500, 2400][kval], pos = new Float32Array(N * 3), dat = new Float32Array(N * 3), v = new Float32Array(N * 3), liv = new Float32Array(N), max = new Float32Array(N), st = new Float32Array(N), al = new Float32Array(N); let h = 0;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('dat', new THREE.BufferAttribute(dat, 3));
    const u = { sol: { value: new THREE.Color(1, 1, 1) }, skygge: { value: new THREE.Color(.6, .7, .9) }, hoy: { value: 700 }, tak: { value: new THREE.Color() }, tett: { value: .003 } };
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u,
      vertexShader: 'attribute vec3 dat; varying float a; varying float d; varying float f; varying float fr; uniform float hoy; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); d=-p.z; fr=float(gl_VertexID)*2.399; a=dat.y*smoothstep(.6,3.,d); f=dat.z; gl_PointSize=min(dat.x*hoy*projectionMatrix[1][1]*.5/max(d,.3),420.); gl_Position=projectionMatrix*p; }',
      fragmentShader: `varying float a; varying float d; varying float f; varying float fr; uniform vec3 sol,skygge,tak; uniform float tett; void main(){ vec2 p=gl_PointCoord-.5; float r=length(p)*2.; if(r>1.||a<.004) discard; float cs=cos(fr), sn=sin(fr); vec2 q=vec2(p.x*cs-p.y*sn,p.x*sn+p.y*cs); float ujevn=.62+.38*sin(q.x*7.+fr)*sin(q.y*6.-fr*1.3)+.2*sin(q.x*15.-q.y*13.+fr); float m=f>.5? smoothstep(1.,.35,r) : pow(1.-r,1.35)*clamp(ujevn,0.,1.3); vec3 c=mix(skygge,sol,clamp(.55-p.y*.9+p.x*.2,0.,1.)); c=mix(tak,c,exp(-tett*tett*d*d)); gl_FragColor=vec4(c,a*m); 
       
#include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); m.frustumCulled = false; m.renderOrder = 5; scene.add(m);
    function skyt(x, y, z, vx, vy, vz, stor, tid, alfa, klump) { const i = h; h = (h + 1) % N; pos.set([x, y, z], i * 3); v.set([vx, vy, vz], i * 3); liv[i] = max[i] = tid; st[i] = stor; al[i] = alfa; dat[i * 3 + 2] = klump; }
    // --- sladdemerker ---
    const Q = [500, 1100, 1800][kval], sp = new Float32Array(Q * 4 * 3), sa = new Float32Array(Q * 4), ix = new Uint32Array(Q * 6); for (let i = 0; i < Q; i++) ix.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2], i * 6);
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('a', new THREE.BufferAttribute(sa, 1)); sg.setIndex(new THREE.BufferAttribute(ix, 1));
    const sm = new THREE.Mesh(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: u, vertexShader: 'attribute float a; varying float b; varying vec3 w; void main(){ b=a; w=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying float b; varying vec3 w; uniform vec3 sol,skygge; void main(){ float k=.72+.28*step(.4,fract(sin(dot(floor(w.xz*70.),vec2(12.9,78.2)))*43758.5)); gl_FragColor=vec4(mix(skygge,sol,.5),b*k);
     
#include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); sm.frustumCulled = false; sm.renderOrder = 1; scene.add(sm); let sh = 0; const sist = [null, null, null, null];
    // --- snøvær ---
    const F = [250, 600, 900][kval], fp = new Float32Array(F * 3); for (let i = 0; i < F * 3; i++) fp[i] = Math.random() * 40; const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3)); const fu = { kam: { value: new THREE.Vector3() }, tid: { value: 0 }, hoy: u.hoy, sol: u.sol };
    const fm = new THREE.Points(fg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: fu, vertexShader: 'uniform vec3 kam; uniform float tid,hoy; varying float a; void main(){ vec3 p=position+vec3(sin(tid*.6+position.y)*.7+tid*.8,-tid*1.1,cos(tid*.5+position.x)*.6); p=mod(p-kam,40.)-20.+kam; vec4 q=modelViewMatrix*vec4(p,1.); a=smoothstep(20.,12.,length(p-kam))*smoothstep(.5,2.5,-q.z); gl_PointSize=max(.045*hoy*projectionMatrix[1][1]*.5/max(-q.z,.3),1.2); gl_Position=projectionMatrix*q; }', fragmentShader: 'varying float a; uniform vec3 sol; void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(mix(vec3(1.),sol,.3),a*.75*smoothstep(1.,.3,r)); }' })); fm.frustumCulled = false; fm.renderOrder = 6; scene.add(fm);
    const R = Math.random;
    // --- Lysglimt-smell: et blaff, en ring på isen og stjerner som spruter ut. Følger bilens fart, så man rekker å se det. ---
    const rg = new THREE.RingGeometry(.92, 1, 56).rotateX(-Math.PI / 2), SM = [8, 14, 20][kval];
    const smell = [0, 1, 2].map(() => {
      const g = new THREE.Group(), mat = f => new THREE.SpriteMaterial({ map: stjerne, color: f, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
      const blaff = new THREE.Sprite(mat(0xffffff)), ring = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: 0xf9a800, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })), sm = [mat(0xffffff), mat(0xf9a800)];
      const biter = Array.from({ length: SM }, (_, i) => { const s = new THREE.Sprite(sm[i % 2]); s.userData.v = new THREE.Vector3(); g.add(s); return s; });
      g.add(blaff, ring); ring.position.y = .06; g.visible = false; g.traverse(o => { o.renderOrder = 7; }); scene.add(g); return { g, blaff, ring, sm, biter, t: 9, vx: 0, vz: 0 };
    }); let smN = 0;
    function smellSteg(dt) {
      for (const s of smell) {
        if (!s.g.visible) continue; s.t += dt; const k = s.t / .95; if (k >= 1) { s.g.visible = false; continue; }
        s.g.position.x += s.vx * dt; s.g.position.z += s.vz * dt; const ut = 1 - (1 - k) ** 3;
        s.blaff.scale.setScalar(1.5 + ut * 5.5); s.blaff.material.opacity = Math.max(0, 1 - k * 2.2); s.blaff.material.rotation = k * 1.2; s.blaff.position.y = 1.2 + ut * 2.2;
        s.ring.scale.setScalar(.6 + ut * 5.2); s.ring.material.opacity = (1 - k) ** 1.5 * .9; for (const m of s.sm) { m.opacity = Math.min(1, (1 - k) * 2); m.rotation = k * 4; }
        for (const b of s.biter) { const v = b.userData.v; v.y -= 7 * dt; b.position.addScaledVector(v, dt); if (b.position.y < .15) { b.position.y = .15; v.y *= -.4; } b.scale.setScalar(b.userData.st * (1 - k * .6)); }
      }
    }
    return {
      u, g: scene,
      stjerne(t) { for (const s of smell) for (const m of [s.blaff.material, ...s.sm]) { m.map = t; m.color.set(Bane.tema === 'jul' || Bane.id === 'verksted' ? 0xffffff : m === s.sm[1] ? 0xf9a800 : 0xffffff); m.blending = Bane.id === 'jul' && m !== s.blaff.material ? THREE.NormalBlending : THREE.AdditiveBlending; } },
      lys(navn, take, tett) { fm.visible = Bane.tema !== 'grotte'; const n = navn === 'natt'; u.sol.value.set(n ? 0xc4d6ff : 0xffe6cf).multiplyScalar(n ? .55 : 1); u.skygge.value.set(n ? 0x4a608f : 0xa9bfe2); u.tak.value.set(take); u.tett.value = tett; },
      // b er bilens tilstand (kjøring eller reprise)
      bil(b, dt) {
        const si = Math.sin(b.yaw), co = Math.cos(b.yaw), sl = b.slip, f = b.fart, pa = (lx, lz) => [b.x + co * lx + si * lz, b.z - si * lx + co * lz];
        const styrke = Math.min(1, sl * Math.min(1, f / 13) + (b.spinn || 0) * .3 * (f > 1 ? 1 : .6)), antall = styrke * [90, 190, 300][kval] * dt * (b.ute ? 1.8 : 1);
        for (let k = 0, nS = Math.floor(antall + R()); k < nS; k++) { // ingen sprut uten sladd eller hjulspinn
          const s = R() < .5 ? 1 : -1, bak = R() < .8, [x, z] = pa(s * .76 + (R() - .5) * .25, bak ? -1.5 : 1.45), ut = 1.5 + R() * 4 * styrke;
          const lat = -Math.sign(b.vinkel || s) * 0; // spruten følger fartsretningen og kastes bakover fra drivhjulene
          const vx = b.vx * (.35 + R() * .35) - si * (b.gass || 0) * (2 + R() * 5) + (R() - .5) * 2.6 + lat, vz = b.vz * (.35 + R() * .35) - co * (b.gass || 0) * (2 + R() * 5) + (R() - .5) * 2.6;
          if (R() < .42) skyt(x, .12, z, vx * 1.1, ut * (.5 + R() * .7), vz * 1.1, .025 + R() * .06, .5 + R() * .5, .9, 1);
          else skyt(x, .25, z, vx * .75, ut * .5, vz * .75, .55 + R() * .95, .8 + R() * 1.3, .28 + .42 * styrke, 0);
        }
        if (b.treff > 1.5) { const n = Math.min(90, b.treff * 11) * (kval ? 1 : .5); for (let k = 0; k < n; k++) skyt(b.x + (R() - .5) * 3.4, .3 + R() * .8, b.z + (R() - .5) * 3.4, b.vx * R() + (R() - .5) * 7, 1.5 + R() * 5.5, b.vz * R() + (R() - .5) * 7, R() < .5 ? .1 + R() * .16 : .8 + R() * 1.2, .7 + R() * .9, .6, R() < .5 ? 1 : 0); }
        // merker
        [[.76, -1.488], [-.76, -1.488], [.76, 1.488], [-.76, 1.488]].forEach(([lx, lz], i) => {
          const a = Math.min(.5, (i < 2 ? sl * .8 + (b.spinn || 0) * .25 : sl * .5) * (f > 1 ? 1 : 0)), [x, z] = pa(lx, lz), s = sist[i];
          if (!s || a < .04 || Math.hypot(x - s.x, z - s.z) > 6) { sist[i] = { x, z, a: 0, l: null }; return; }
          const dx = x - s.x, dz = z - s.z, l = Math.hypot(dx, dz); if (l < .5) return;
          const w = .075 + sl * .035, nx = dz / l * w, nz = -dx / l * w, y = .014 + i * .001, V = s.l || [s.x + nx, s.z + nz, s.x - nx, s.z - nz], n = [x + nx, z + nz, x - nx, z - nz], o = sh * 12;
          sp.set([V[0], y, V[1], V[2], y, V[3], n[0], y, n[1], n[2], y, n[3]], o); sa.set([s.a, s.a, a, a], sh * 4); sh = (sh + 1) % Q; sist[i] = { x, z, a, l: n };
          sg.attributes.position.needsUpdate = sg.attributes.a.needsUpdate = true;
        });
      },
      glimt(x, z, vx, vz) {
        const q = smell[smN++ % smell.length]; q.t = 0; q.g.visible = true; q.g.position.set(x, 0, z); q.vx = vx * .8; q.vz = vz * .8; q.blaff.position.y = 1.2;
        for (const b of q.biter) { const a = R() * 6.3, f = 2.5 + R() * 4; b.position.set(0, 1.1, 0); b.userData.v.set(Math.cos(a) * f, 2 + R() * 4, Math.sin(a) * f); b.userData.st = .35 + R() * .5; }
        for (let k = 0; k < 26; k++) { const a = R() * 6.3; skyt(x, 1.1, z, vx * .7 + Math.cos(a) * 4 * R(), 1 + R() * 4, vz * .7 + Math.sin(a) * 4 * R(), .06 + R() * .12, .5 + R() * .6, 1, 1); } },
      sno(x, z, vx, vz) { for (let k = 0; k < [90, 170, 260][kval]; k++) { const a = R() * 6.3, f = R() * 6, klump = R() < .55; skyt(x + (R() - .5), .3 + R() * 2, z + (R() - .5), vx * R() * .8 + Math.cos(a) * f, 1 + R() * 7, vz * R() * .8 + Math.sin(a) * f, klump ? .08 + R() * .2 : .8 + R() * 1.4, .8 + R() * 1.1, klump ? 1 : .6, klump ? 1 : 0); } },
      oppdater(dt, t, kam, hoy) {
        smellSteg(dt);
        u.hoy.value = hoy; fu.kam.value.copy(kam.position); fu.tid.value = t;
        for (let i = 0; i < N; i++) { if (liv[i] <= 0) { if (dat[i * 3 + 1]) dat[i * 3 + 1] = 0; continue; } liv[i] -= dt; const j = i * 3, k = dat[j + 2] > .5, dr = Math.exp(-dt * (k ? .7 : 2.3)); v[j] *= dr; v[j + 2] *= dr; v[j + 1] = v[j + 1] * dr - (k ? 9.8 : .7) * dt; pos[j] += v[j] * dt; pos[j + 1] += v[j + 1] * dt; pos[j + 2] += v[j + 2] * dt; if (pos[j + 1] < .04) { pos[j + 1] = .04; v[j + 1] *= -.2; } const q = Math.max(0, liv[i] / max[i]); dat[j] = st[i] * (k ? 1 : 1 + (1 - q) * 2.6); dat[j + 1] = al[i] * (k ? Math.min(1, q * 3) : q * q * Math.min(1, (1 - q) * 9 + .2)); }
        g.attributes.position.needsUpdate = g.attributes.dat.needsUpdate = true;
      },
      nullstill() { sa.fill(0); sg.attributes.a.needsUpdate = true; liv.fill(0); sist.fill(null); for (const s of smell) s.g.visible = false; }
    };
  }
  return { lag };
})();
