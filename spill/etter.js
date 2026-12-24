// Etterbehandling: glød rundt det som lyser, mørkere hjørner og litt korn mot striper i himmelen.
// Scenen tegnes til et eget bilde, gløden lages i kvart og åttendedels oppløsning og legges oppå til slutt.
const Etter = (() => {
  const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  const mat = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false });
  function lag(ren, kval) {
    const HF = THREE.HalfFloatType, valg = { type: HF, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    const hoved = new THREE.WebGLRenderTarget(4, 4, { type: HF, samples: 4, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    const a1 = new THREE.WebGLRenderTarget(2, 2, valg), a2 = a1.clone(), b1 = a1.clone(), b2 = a1.clone();
    const tri = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)).setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2)));
    tri.frustumCulled = false; const sc = new THREE.Scene(), kam = new THREE.Camera(); sc.add(tri);
    // 1: ta ut det lyseste og krymp (13 prøver, så små lyspunkter ikke blafrer)
    const lyst = mat(`uniform sampler2D t; uniform vec2 px; uniform float terskel; varying vec2 vUv;
      vec3 h(vec2 o){ vec3 c = min(texture2D(t, vUv + o * px).rgb, vec3(24.)); float l = max(c.r, max(c.g, c.b)); return c * smoothstep(terskel, terskel + .9, l); }
      void main(){ vec3 s = h(vec2(0.)) * .25 + (h(vec2(-2.,-2.)) + h(vec2(2.,-2.)) + h(vec2(-2.,2.)) + h(vec2(2.,2.))) * .0625 + (h(vec2(-1.,-1.)) + h(vec2(1.,-1.)) + h(vec2(-1.,1.)) + h(vec2(1.,1.))) * .125; gl_FragColor = vec4(s, 1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, terskel: { value: 1 } });
    // 2: uskarphet én vei om gangen
    const uskarp = mat(`uniform sampler2D t; uniform vec2 d; varying vec2 vUv;
      void main(){ vec3 s = texture2D(t, vUv).rgb * .2270270; s += (texture2D(t, vUv + d * 1.3846154).rgb + texture2D(t, vUv - d * 1.3846154).rgb) * .3162162; s += (texture2D(t, vUv + d * 3.2307692).rgb + texture2D(t, vUv - d * 3.2307692).rgb) * .0702703; gl_FragColor = vec4(s, 1.); }`, { t: { value: null }, d: { value: new THREE.Vector2() } });
    // 3: sett sammen
    const ut = new THREE.ShaderMaterial({ vertexShader: VS, depthTest: false, depthWrite: false, uniforms: { t: { value: hoved.texture }, g1: { value: a1.texture }, g2: { value: b1.texture }, styrke: { value: .6 }, kant: { value: .3 }, tid: { value: 0 }, fart: { value: 0 }, tone: { value: new THREE.Vector3(1, 1, 1) } }, fragmentShader: `uniform sampler2D t, g1, g2; uniform float styrke, kant, tid, fart; uniform vec3 tone; varying vec2 vUv;
      void main(){ vec2 q0 = vUv - vec2(.5, .46); vec3 c0 = texture2D(t, vUv).rgb;
        if (fart > .01) { float k = fart * max(0., dot(q0, q0) - .07) * .02, j = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453); c0 = (c0 + texture2D(t, vUv - q0 * k * (.5 + j)).rgb + texture2D(t, vUv - q0 * k * (1.5 + j)).rgb + texture2D(t, vUv - q0 * k * (2.5 + j)).rgb) * .25; } // kantene strekkes i fart
        vec3 c = c0 * tone + (texture2D(g1, vUv).rgb * .55 + texture2D(g2, vUv).rgb * .75) * styrke;
        vec2 q = vUv - .5; c *= 1. - kant * smoothstep(.25, .95, dot(q, q) * 2.2);
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy + tid, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.; }` });
    let paa = true, W = 4, H = 4;
    const pass = (m, til) => { tri.material = m; ren.setRenderTarget(til); ren.render(sc, kam); };
    ren.info.autoReset = false;
    return {
      get paa() { return paa; }, settPaa(v) { paa = v; },
      lys(natt) { lyst.uniforms.terskel.value = natt ? .62 : 1.3; ut.uniforms.styrke.value = natt ? .85 : .28; ut.uniforms.kant.value = natt ? .42 : .26; ut.uniforms.tone.value.set(natt ? .96 : 1.04, 1, natt ? 1.07 : .97); },
      fart(v) { ut.uniforms.fart.value = v; },
      storrelse(w, h) { W = Math.max(4, w | 0); H = Math.max(4, h | 0); hoved.setSize(W, H); const x = Math.max(2, W >> 2), y = Math.max(2, H >> 2); a1.setSize(x, y); a2.setSize(x, y); b1.setSize(Math.max(2, x >> 1), Math.max(2, y >> 1)); b2.setSize(Math.max(2, x >> 1), Math.max(2, y >> 1)); },
      tegn(scene, kamera, t = 0) {
        ren.info.reset();
        if (!paa) { ren.setRenderTarget(null); ren.render(scene, kamera); return; }
        ren.setRenderTarget(hoved); ren.render(scene, kamera);
        lyst.uniforms.t.value = hoved.texture; lyst.uniforms.px.value.set(1 / W, 1 / H); pass(lyst, a2);
        uskarp.uniforms.t.value = a2.texture; uskarp.uniforms.d.value.set(1 / a1.width, 0); pass(uskarp, a1);
        uskarp.uniforms.t.value = a1.texture; uskarp.uniforms.d.value.set(0, 1 / a1.height); pass(uskarp, a2);
        uskarp.uniforms.t.value = a2.texture; uskarp.uniforms.d.value.set(1 / b1.width, 0); pass(uskarp, b2);
        uskarp.uniforms.t.value = b2.texture; uskarp.uniforms.d.value.set(0, 1.4 / b1.height); pass(uskarp, b1);
        uskarp.uniforms.t.value = b1.texture; uskarp.uniforms.d.value.set(1.4 / b1.width, 0); pass(uskarp, b2);
        uskarp.uniforms.t.value = b2.texture; uskarp.uniforms.d.value.set(0, 1 / b1.height); pass(uskarp, b1);
        ut.uniforms.g1.value = a2.texture; ut.uniforms.tid.value = (t * 60 | 0) % 64; pass(ut, null);
      }
    };
  }
  return { lag };
})();
